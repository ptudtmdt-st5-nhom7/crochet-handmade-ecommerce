const { createHmac, randomBytes, randomInt, timingSafeEqual } = require('node:crypto');
const { emailValue, OrderError } = require('../validators/order');
const { transaction } = require('../repositories/order.repository');
const { smtpTransport } = require('./email');

// Một tiến trình local dùng khóa tạm. Nhiều tiến trình cần cùng một khóa bí mật.
const key = process.env.LENLY_OTP_SECRET || randomBytes(32);
const digest = (account, code) => createHmac('sha256', key)
  .update(JSON.stringify([account.id, account.email, account.password_hash, code])).digest();

function createRecovery(pool, requirePassword, hashForStorage) {
  const requests = new Map();
  function limit(ip) {
    const now = Date.now();
    for (const [address, row] of requests) if (row.until <= now) requests.delete(address);
    const row = requests.get(ip) || { count: 0, until: now + 900000 };
    if (++row.count > 12) throw new OrderError(429, 'OTP_LIMIT', 'Quá nhiều yêu cầu. Vui lòng thử lại sau 15 phút.');
    requests.set(ip, row);
  }

  async function request(req) {
    limit(req.ip);
    const email = emailValue(req.body?.email);
    if (!email) throw new OrderError(400, 'EMAIL_INVALID', 'Hãy nhập địa chỉ email hợp lệ.');
    const { rows: [account] } = await pool.query(
      "SELECT id,email,password_hash FROM shop_accounts WHERE email=$1 AND active AND role='customer'", [email]);
    if (!account) throw new OrderError(400,'EMAIL_NOT_REGISTERED','Email này chưa được đăng ký hoặc tài khoản chưa hoạt động. Vui lòng kiểm tra lại email.');
    const sender = process.env.LENLY_OTP_GMAIL;
    const transport = process.env.LENLY_BREVO_API_KEY
      ? require('./otp-https').brevoTransport(process.env)
      : sender
      ? require('nodemailer').createTransport({
          host: 'smtp.gmail.com', port: 465, secure: true, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
          auth: {user: sender, pass: process.env.LENLY_OTP_APP_PASSWORD}
        })
      : smtpTransport();
    if (!transport) throw new OrderError(503, 'MAIL_UNAVAILABLE', 'Chưa cấu hình gửi email. Vui lòng liên hệ Lenly.');
    const code = String(randomInt(1000000)).padStart(6,'0');
    const hash = digest(account, code);
    const result = await pool.query(
      "INSERT INTO shop_password_resets(account_id,digest) VALUES($1,$2) " +
      "ON CONFLICT(account_id) DO UPDATE SET digest=$2, attempts=0, requested_at=now() " +
      "WHERE shop_password_resets.requested_at <= now() - interval '60 seconds'", [account.id,hash]);
    if (!result.rowCount) throw new OrderError(429,'OTP_COOLDOWN','Mã vừa được yêu cầu. Vui lòng chờ 60 giây trước khi gửi lại.');
    try {
      const sent = await transport.sendMail({
        from: sender || process.env.M3_SMTP_FROM, to: {address: account.email},
        subject: 'Lenly Crochet | Mã đặt lại mật khẩu',
        text: 'Mã OTP Lenly của bạn là ' + code + '. Mã dùng một lần và hết hạn sau 5 phút. ' +
          'Không chia sẻ mã này. Nếu bạn không yêu cầu, hãy bỏ qua thư.'
      });
      if (sent?.rejected?.length) throw Error('Recipient rejected');
      return { accepted:true };
    } catch (error) {
      console.error('Lenly OTP:',error.code || 'SEND_FAILED',error.responseCode || '');
      await pool.query('DELETE FROM shop_password_resets WHERE account_id=$1 AND digest=$2',
        [account.id, hash]).catch(() => {});
      throw new OrderError(503,'MAIL_UNAVAILABLE','Không gửi được mã OTP. Vui lòng thử lại sau.');
    }
  }

  async function reset(req) {
    const email = emailValue(req.body?.email);
    const { code, newPassword } = req.body || {};
    requirePassword(newPassword);
    const invalid = new OrderError(400, 'OTP_INVALID', 'Mã không đúng hoặc đã hết hạn. Vui lòng kiểm tra lại.');
    if (!email || typeof code !== 'string' || !/^\d{6}$/.test(code)) throw invalid;
    const changed = await transaction(pool, async db => {
      const { rows: [row] } = await db.query(
        "SELECT a.id,a.email,a.password_hash,r.digest FROM shop_accounts a " +
        "JOIN shop_password_resets r ON r.account_id=a.id WHERE a.email=$1 AND a.active " +
        "AND a.role='customer' AND r.attempts<5 AND r.requested_at>now()-interval '5 minutes' FOR UPDATE OF a,r",
        [email]);
      if (!row) return false;
      if (!timingSafeEqual(row.digest,digest(row,code))) {
        await db.query('UPDATE shop_password_resets SET attempts=attempts+1 WHERE account_id=$1',[row.id]);
        return false;
      }
      await db.query('UPDATE shop_accounts SET password_hash=$1 WHERE id=$2',[await hashForStorage(newPassword),row.id]);
      await db.query('DELETE FROM shop_sessions WHERE account_id=$1',[row.id]);
      await db.query('DELETE FROM shop_password_resets WHERE account_id=$1',[row.id]);
      return true;
    });
    if (!changed) throw invalid;
    return { changed: true };
  }
  return { request, reset };
}
module.exports = { createRecovery };
