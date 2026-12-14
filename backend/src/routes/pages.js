const express = require("express");
const path = require("node:path");

// Chỉ công khai các trang đã liệt kê. Checkout kiểm tra phiên trước khi trả HTML.
module.exports = function mountPages(app, accounts) {
  const storeRoot = path.resolve(__dirname, '../../../frontend');
  // Chỉ lưu tài nguyên tĩnh trên Render. Dev local luôn kiểm tra bản mới.
  const onRender = process.env.RENDER === 'true';
  const images = { index: false, maxAge: onRender ? '1h' : 0 };
  const code = { index: false, maxAge: onRender ? '2m' : 0 };
  for (const directory of ['css', 'assets', 'js']) {
    app.use('/' + directory, express.static(path.join(storeRoot, directory), directory === 'assets' ? images : code));
  }
  // Giữ đường dẫn ảnh đã lưu trong PostgreSQL.
  const assets = path.join(storeRoot, 'assets');
  app.use('/images/catalog-materials', express.static(path.join(assets, 'images/materials'), images));
  for (const dir of ['images/products', 'images/brand', 'images/banners', 'icons']) {
    app.use('/images', express.static(path.join(assets, dir), images));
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
    "register",
    "account",
    "custom",
    "admin",
    "payment"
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
};
