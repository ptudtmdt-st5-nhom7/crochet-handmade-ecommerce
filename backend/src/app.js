const express = require("express");
const path = require("node:path");
const { createOrderRouter } = require("./routes/orders");
const { createAccounts } = require("./services/accounts");

const { sendError, isDatabaseUnavailable } = require('./utils/http');
const handleError = require('./middlewares/error');

function createApp(pool) {
  const app = express();
  const accounts = createAccounts(pool);
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
  if (Number.isInteger(proxyHops) && proxyHops > 0) {
    app.set("trust proxy", proxyHops);
  }

  const parseJson = express.json();
  app.use((req,res,next) => {
    const customUpload = req.method === "POST"
      && /^\/api\/order-flow\/custom\/requests(?:\/[0-9a-f-]+\/revise)?\/?$/i.test(req.path);
    if (customUpload) return next();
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

  const storeRoot = path.resolve(__dirname, '../../frontend');
  for (const directory of ['css', 'assets', 'js']) {
    app.use('/' + directory, express.static(path.join(storeRoot, directory), { index: false }));
  }
  // Giữ đường dẫn ảnh đã lưu trong PostgreSQL.
  const assets = path.join(storeRoot, 'assets');
  app.use('/images/catalog-materials', express.static(path.join(assets, 'images/materials')));
  for (const dir of ['images/products', 'images/brand', 'images/banners', 'icons']) {
    app.use('/images', express.static(path.join(assets, dir)));
  }
  app.get(/^\/pages\/([\w-]+)\.html$/, (req, res) => {
    const search = new URL(req.originalUrl, 'http://localhost').search;
    res.redirect('/' + req.params[0] + '.html' + search);
  });
  // Giữ liên kết cũ, kể cả mã thanh toán và trang quay về.
  app.get(/^\/(account|admin|custom|payment|register)-m4\.html$/, (req,res) => {
    res.redirect('/' + req.params[0] + '.html' + new URL(req.originalUrl, 'http://localhost').search);
  });
  // Trang chủ
  app.get(["/", "/index.html"], (_req, res) => {
    res.sendFile(path.join(storeRoot, "index.html"));
  });

  // Các trang chức năng
  for (const page of [
    "products",
    "product-detail",
    "cart",
    "gift-builder",
    "about",
    "track-order",
    "product-reviews",
    "register"
  ]) {
    app.get("/" + page + ".html", (_req, res) => {
      res.sendFile(path.join(storeRoot, "pages", page + ".html"));
    });
  }
  app.get("/admin-orders.html", (_req, res) => res.redirect("/admin.html"));
  app.get(/^\/pages\/product-details\/product-([a-z]{2}-\d{3})\.html$/, (req, res) =>
    res.redirect("/product-detail.html?id=" + req.params[0].toUpperCase()));
  app.get("/checkout.html", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const account = await accounts.current(req);
    if (!account) {
      const queryStart = req.originalUrl.indexOf("?");
      const selection = queryStart === -1 ? "" : req.originalUrl.slice(queryStart);
      const query = new URLSearchParams({ returnTo: "checkout.html" + selection });
      return res.redirect("/account.html?" + query);
    }
    if (account.role !== "customer") return res.redirect("/admin.html");
    res.sendFile(path.join(storeRoot, "pages", "checkout.html"));
  });
  for (const page of ["account", "custom", "admin", "payment"]) {
    app.get("/" + page + ".html", (_req, res) => res.sendFile(path.join(storeRoot, "pages", page + ".html")));
  }

  app.use(handleError);
  return app;
}
module.exports = { createApp };
