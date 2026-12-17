const express = require("express");
const mountPages = require("./routes/pages");
const { createOrderRouter } = require("./routes/orders");
const { createAccounts } = require("./services/accounts");

const { sendError, isDatabaseUnavailable } = require('./utils/http');
const handleError = require('./middlewares/error');

function createApp(pool,{preview=false}={}) {
  const app = express();
  if(preview){
    const {previewPool,previewRequest}=require('./services/preview');
    pool=previewPool(pool);
    app.use(previewRequest);
  }
  const accounts = createAccounts(pool);
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (Number.isInteger(proxyHops) && proxyHops > 0) {
    app.set("trust proxy", proxyHops);
  }

  app.get('/images/studio/:id.webp',async(req,res,next)=>{
    if(!/^[a-f0-9]{32}$/.test(req.params.id))return next();
    try{
      const {rows}=await pool.query('SELECT content FROM studio_images WHERE id=$1',[req.params.id]);
      if(!rows.length)return res.sendStatus(404);
      res.set('X-Content-Type-Options','nosniff').type('image/webp').send(rows[0].content);
    }catch(error){next(error)}
  });
  const parseJson = express.json();
  const parseChatUpload = express.json({ limit: '3mb' });
  app.use((req,res,next) => {
    const customUpload = req.method === "POST"
      && /^\/api\/order-flow\/custom\/requests(?:\/[0-9a-f-]+\/revise)?\/?$/i.test(req.path);
    if (customUpload) return next();
    if (req.method === 'POST' && /^\/api\/order-flow\/support\/[0-9a-f-]{36}\/?$/i.test(req.path)) {
      return parseChatUpload(req, res, next);
    }
    parseJson(req,res,next);
  });

  // Kiểm tra máy chủ Express.
  app.get("/health", (req, res) => {
    res.json({
      status: "ok",
      service: "crochet-backend",
    });
  });

  // Kiểm tra kết nối PostgreSQL bằng một truy vấn thật.
  app.get("/health/db", async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT current_database() AS database, NOW() AS time"
      );

      res.json({
        status: "ok",
        database: result.rows[0].database,
        time: result.rows[0].time,
      });
    } catch (error) {
      console.error(
        "Kiem tra PostgreSQL that bai:",
        error.code || "DB_ERROR"
      );

      res.status(503).json({
        status: "error",
        message: "Khong ket noi duoc PostgreSQL.",
      });
    }
  });


  app.get('/api/shopper', async (req,res,next) => {
    try {
      const account = await accounts.current(req);
      res.set('Cache-Control','no-store').json({ id: account?.id ?? null });
    } catch (error) { next(error); }
  });

  app.use('/api/products', require('./routes/products')(pool));
  app.use("/api/order-flow", createOrderRouter(pool, { accounts, sendError, isDatabaseUnavailable }));

  mountPages(app, accounts);

  app.use(handleError);
  return app;
}
module.exports = { createApp };
