const path = require('node:path');
const fs = require('node:fs');

// Các lệnh thực hành chỉ được chạy trên PostgreSQL của máy cá nhân.
module.exports = function checkLocal() {
  const file = path.resolve(__dirname, '../../.env');
  if (!fs.existsSync(file)) throw Error('Hãy sao chép backend/.env.example thành backend/.env.');
  const config = require('dotenv').parse(fs.readFileSync(file));
  for (const key of ['PORT','PGHOST','PGPORT','PGDATABASE','PGUSER','PGPASSWORD']) {
    if (!config[key]?.trim()) throw Error('Thiếu ' + key + ' trong backend/.env');
    if (process.env[key] !== undefined && process.env[key] !== config[key]) {
      throw Error(key + ' trong Terminal khác backend/.env. Kiểm tra lại trước khi chạy.');
    }
  }
  if (process.env.DATABASE_URL || config.DATABASE_URL ||
      !['localhost','127.0.0.1','::1'].includes(config.PGHOST)) {
    throw Error('Chỉ dùng PostgreSQL local. Không đặt DATABASE_URL khi thực hành.');
  }
  for (const key of ['PORT','PGPORT']) {
    if (!/^\d+$/.test(config[key]) || +config[key] < 1 || +config[key] > 65535) throw Error(key + ' không hợp lệ.');
  }
};
