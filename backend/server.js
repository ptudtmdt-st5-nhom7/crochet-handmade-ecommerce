const pool = require('./src/config/db');
const { createApp } = require('./src/app');
const { startOrderMail } = require('./src/services/email');
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

const server = createApp(pool).listen(port, host);
server.once('listening', () => {
  console.log('Lenly http://' + host + ':' + port);
  startOrderMail(pool);
});
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Cổng đang được sử dụng: ' + port : error.code);
  process.exitCode = 1;
  pool.end();
});
