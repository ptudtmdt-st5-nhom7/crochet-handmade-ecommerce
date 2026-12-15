const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const readline = require('node:readline/promises');
const { Writable } = require('node:stream');
const nodemailer = require('nodemailer');
const env = path.resolve(__dirname,'../../backend/.env');

async function setup() {
  if (!process.stdin.isTTY || !fs.existsSync(env)) throw Error('Mở Terminal trong dự án và kiểm tra file backend/.env.');
  let hide = false;
  const output = new Writable({write(chunk,encoding,done) {
    if (!hide) process.stdout.write(chunk);
    done();
  }});
  const rl = readline.createInterface({input:process.stdin,output,terminal:true,historySize:0});
  let user,pass;
  try {
    user = (await rl.question('Gmail cá nhân gửi OTP: ')).trim();
    if (!/^[a-z0-9._+-]+@gmail\.com$/i.test(user)) throw Error('Cần địa chỉ @gmail.com.');
    hide = true;
    for (;;) {
      process.stdout.write('Dán mật khẩu ứng dụng Google (16 ký tự, nhập ẩn, có thể giữ khoảng trắng): ');
      pass = (await rl.question('')).replace(/[\s\u200B-\u200D\u2060]/gu,'');
      if (/^[a-z0-9]{16}$/i.test(pass)) break;
      console.log();
      console.log(pass.length === 0 ? 'Chưa nhận được ký tự nào. Thử Ctrl+Shift+V rồi Enter.' :
        pass.length !== 16 ? 'Đã nhận ' + pass.length + '/16 ký tự sau khi bỏ khoảng trắng. Dán lại mã đầy đủ.' :
        'Có ký tự ngoài chữ cái A-Z và chữ số. Chuyển bàn phím sang ENG và thử lại.');
    }
  } finally {
    rl.close();
    console.log();
  }
  const smtp = nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,
    auth:{user,pass}, connectionTimeout:10000, socketTimeout:15000});
  try { await smtp.verify(); }
  catch (e) { throw Error('Không kết nối được Gmail (' + (e.code || 'SMTP') + '). Chưa lưu thay đổi.'); }
  finally { smtp.close(); }
  const old = fs.readFileSync(env,'utf8');
  const config = require('dotenv').parse(old);
  const secret = config.LENLY_OTP_SECRET || randomBytes(32).toString('hex');
  const kept = old.split(/\r?\n/).filter(line=>!/^\s*(export\s+)?LENLY_OTP_(GMAIL|APP_PASSWORD|SECRET)\s*=/.test(line));
  const updated = kept.join('\n').trimEnd() + '\nLENLY_OTP_GMAIL=' + user +
    '\nLENLY_OTP_APP_PASSWORD=' + pass + '\nLENLY_OTP_SECRET=' + secret + '\n';
  const temp = env + '.' + randomBytes(6).toString('hex') + '.env';
  try {
    fs.writeFileSync(temp,updated,{flag:'wx',mode:0o600});
    fs.renameSync(temp,env);
  } finally { fs.rmSync(temp,{force:true}); }
  console.log('Gmail đã xác thực. Đã lưu trong backend/.env. Khởi động lại Lenly để áp dụng.');
}
setup().catch(error=>{console.error(error.message);process.exitCode=1;});
