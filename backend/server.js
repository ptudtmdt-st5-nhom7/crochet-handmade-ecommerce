const pool = require('./src/config/db');
const { createApp } = require('./src/app');
const { startOrderMail } = require('./src/services/email');
const port = Number(process.env.PORT || 3000);
const host = process.env.RENDER === "true" ? "0.0.0.0" : (process.env.HOST || "127.0.0.1");

async function start() {
  if (process.env.RENDER === 'true' && process.env.DATABASE_URL) {
    await require('../database/migrate').run(pool, 'migrate');
  }
  listen();
}
start().catch(async error => {
  console.error('Startup failed',error.code || error.message);
  process.exitCode = 1;
  await pool.end();
});

function listen() {
  const server = createApp(pool,{preview:process.env.RENDER==='true'}).listen(port, host);
  server.once('listening', () => {
    console.log('Lenly http://' + host + ':' + port);
    startOrderMail(pool);
  });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? 'Cổng đang được sử dụng: ' + port : error.code);
    process.exitCode = 1;
    pool.end();
  });
}
