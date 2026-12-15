const net = require('node:net');
const { migrations, required, demo, status } = require('../../database/migrate');

async function check(pool) {
  const port = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('PORT không hợp lệ.');
  const { rows:[db] } = await pool.query('SELECT current_database() AS name, inet_server_port() AS port');
  console.log('PostgreSQL:', db.name, 'cổng', db.port);
  const applied = await status(pool);
  const missing = [...migrations,...required].filter(f => !applied.has(f.name));
  if (missing.length) throw Error('Thiếu ' + missing.length + ' file nền. Xem npm run db:status và database/README.md.');
  const tables = migrations.flatMap(f => Array.from(
    f.sql.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?(\w+)/gi), match => match[1]));
  const { rows } = await pool.query(
    "SELECT name FROM unnest($1::text[]) AS name WHERE to_regclass('public.' || name) IS NULL", [tables]);
  if (rows.length) throw Error('Thiếu bảng: ' + rows.map(r => r.name).join(', '));
  console.log('Đã kiểm tra', tables.length, 'bảng và lịch sử migration.');
  const { rows:[counts] } = await pool.query(`SELECT
    (SELECT count(*) FROM categories) categories,
    (SELECT count(*) FROM products WHERE is_active) products,
    (SELECT count(*) FROM cod_shipping_areas WHERE id LIKE 'province-%') provinces,
    (SELECT count(*) FROM shop_shipping_rates) rates`);
  console.log(counts, 'Demo:', demo.filter(f => applied.has(f.name)).length + '/' + demo.length);
  if (!Number(counts.categories) || !Number(counts.provinces) || !Number(counts.rates)) throw Error('Thiếu dữ liệu nền.');
  const length = (process.env.M3_ADMIN_PASSWORD || '').length;
  if (length < 12 || length > 256) console.warn('Đặt M3_ADMIN_PASSWORD từ 12 đến 256 ký tự để đăng nhập /admin.html.');
  const { provider } = require('../../backend/src/config/payment').paymentConfig();
  if (provider === 'demo') console.log('Thanh toán: COD và mô phỏng local, không trừ tiền.');
  else if (provider === 'vnpay') console.log('Thanh toán: COD và VNPay Sandbox. Chưa xác minh khóa với cổng.');
  else console.warn('Chỉ có COD. Để thử thanh toán trên máy cá nhân, đặt M4_PAYMENT_MODE=demo và khởi động lại.');

  await new Promise((resolve, reject) => {
    const socket = net.createServer().once('error', async error => {
      if (error.code !== 'EADDRINUSE') return reject(error);
      try {
        const url = 'http://' + host + ':' + port;
        const get = async route => (await fetch(url + route,{signal:AbortSignal.timeout(3000)})).json();
        if ((await get('/health')).service !== 'crochet-backend' || (await get('/health/db')).database !== db.name) throw error;
        console.log('Lenly đang chạy trên cổng', port);
        resolve();
      } catch { reject(Error('Cổng ' + port + ' đang bận hoặc backend dùng database khác.')); }
    });
    socket.listen(port, host, () => socket.close(() => {
      console.log('Cổng web sẵn sàng:',port);
      resolve();
    }));
  });
}
module.exports = { check };
if (require.main === module) {
  const [major,minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 13)) {
    console.error('Cần Node.js >=22.13. Khuyến nghị Node.js 24.');
    process.exit(1);
  }
  const backend = require('node:module').createRequire(require.resolve('../../backend/package.json'));
  for (const dep of Object.keys(backend('./package.json').dependencies)) {
    try { backend.resolve(dep); }
    catch { console.error('Thiếu ' + dep + '. Chạy npm install ở thư mục gốc.'); process.exit(1); }
  }
  try { backend('./src/config/local')(); }
  catch (error) { console.error(error.message); process.exit(1); }
  console.log('Đã kiểm tra Node.js', process.version, 'thư viện và backend/.env');
  const pool = require('../../backend/src/config/db');
  check(pool).catch(e => {console.error(e.message); process.exitCode = 1;}).finally(() => pool.end());
}
