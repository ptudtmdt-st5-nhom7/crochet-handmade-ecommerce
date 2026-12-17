const express = require("express");
const { createHash, randomBytes, timingSafeEqual } = require("node:crypto");
const { createOrdersService } = require("../services/orders");
const { giftTemplates } = require("../services/gifts");
const { OrderError, orderCodePattern } = require("../validators/order");
const { addStoreRoutes } = require("../routes/store");
const { createFulfillment } = require("../services/fulfillment");
const { addReviewRoutes } = require("../routes/reviews");
const { addSupportRoutes } = require("./support");

const sessionAge = 8 * 60 * 60 * 1000;
const passwordHash = value => createHash("sha256").update(value).digest();

function createOrderRouter(pool, { accounts, sendError, isDatabaseUnavailable }) {
  const router = express.Router();
  let revision = randomBytes(12).toString('hex');
  router.use((req,res,next)=>{
    const quote = req.method === 'POST' && ['/cod/quote','/admin/orders/quote'].includes(req.path);
    const readReceipt = /^\/admin\/support\/[^/]+\/read$/.test(req.path);
    if(!quote && !readReceipt && ['POST','PUT','PATCH','DELETE'].includes(req.method))res.once('finish',()=>{
      if(res.statusCode<400)revision=randomBytes(12).toString('hex');
    });
    next();
  });
  router.get('/admin/revision',requireAdmin,(req,res)=>{
    const data = req.query.access === '1' ? { revision, sections:req.allowedSections ?? null } : revision;
    res.set('Cache-Control','no-store').json({data});
  });
  const orders = createOrdersService(pool);
  const fulfillment = createFulfillment(pool);
  const sessions = new Map();
  const adminName = process.env.M3_ADMIN_NAME?.trim() || "admin";
  const password = process.env.M3_ADMIN_PASSWORD;
  const expectedPassword = password && password.length >= 12 && password.length <= 256 ? passwordHash(password) : null;

  function sessionFrom(req) {
    const token = req.headers.cookie?.match(/(?:^|;\s*)lenly_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
    return { token, session: sessions.get(token) };
  }

  const sales = ["orders","custom","support"];
  const stock = ["products","variants","categories","gifts"];
  const permissions = { sales, stock, manager: ["dashboard","reviews","costs","expenses","cash", ...sales, ...stock, "vouchers", "promotions", "shipping"] };

  async function requireAdmin(req, res, next) {
    const { token, session } = sessionFrom(req);
    if (!session || session.expires <= Date.now()) {
      sessions.delete(token);
      try {
        const account = await accounts.current(req);
        if (account?.role === "admin" || account?.staffRole) {
          if (account.role !== "admin") {
            const allowed = permissions[account.staffRole] || [];
            const path = req.route.path;
            const section = path === "/admin/manage/:section" ? req.params.section : path.split("/")[2];
            const permitted = path === "/admin/revision" || path === "/admin/access" || path === "/admin/logout"
              || (section === "manage" ? allowed.includes(path.split("/")[3])
                : allowed.includes(section));
            if (!permitted) return sendError(res,403,"ADMIN_FORBIDDEN","Bạn chưa có quyền thực hiện thao tác này.");
            req.allowedSections = allowed;
          }
          req.adminAccountId = account.id;
          req.adminName = "account:" + account.id;
          return next();
        }
      } catch (error) {
        return sendError(res, 503, "ADMIN_UNAVAILABLE", "Chưa kiểm tra được quyền quản trị.");
      }
      return sendError(res, 401, "ADMIN_REQUIRED", "Vui lòng đăng nhập quản trị.");
    }
    req.adminName = session.name;
    next();
  }

  function endpoint(handler) {
    return async (req, res) => {
      try {
        await handler(req, res);
      } catch (error) {
        if (error instanceof OrderError) {
          return sendError(res, error.status, error.code, error.message);
        }
        console.error("Lenly COD:", error.code ?? error.name);
        if (isDatabaseUnavailable(error)) {
          return sendError(res, 503, "DATABASE_UNAVAILABLE", "Cơ sở dữ liệu tạm thời chưa sẵn sàng.");
        }
        return sendError(res, 500, "INTERNAL_ERROR", "Đã xảy ra lỗi máy chủ.");
      }
    };
  }

  router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "POST") return next();
    if (!req.is("application/json")) return sendError(res, 415, "JSON_REQUIRED", "Yêu cầu cần gửi dạng JSON.");
    const origin = req.get("Origin");
    const sameHost = origin === `https://${req.get("Host")}` || origin === `http://${req.get("Host")}`;
    if ((origin && !sameHost) || req.get("Sec-Fetch-Site") === "cross-site") {
      return sendError(res, 403, "ORIGIN_FORBIDDEN", "Yêu cầu phải đến từ trang Lenly.");
    }
    next();
  });

  router.get("/shipping-areas", endpoint(async (req, res) => {
    res.json({ data: await orders.shippingAreas(req.query.method === "sandbox", req.query.level === "province") });
  }));

  router.get("/gift-sets", endpoint(async (_req, res) => {
    res.json({ data: await giftTemplates(pool) });
  }));

  const checkout = require('../controllers/order.controller')(accounts, orders);
  router.post("/cod/quote", endpoint(checkout.quote));
  router.post("/cod/orders", endpoint(checkout.create));

  router.post("/cod/lookup", endpoint(async (req, res) => {
    const result = await orders.lookup(req.body, req.ip);
    if (result.locked) {
      return sendError(res, 429, "LOOKUP_LIMITED", "Tra cứu tạm khóa 15 phút sau nhiều lần thử sai.");
    }
    if (!result.order) {
      return sendError(res, 404, "LOOKUP_FAILED", "Không tìm thấy đơn hàng phù hợp.");
    }
    res.json({ data: result.order });
  }));

  router.post("/cod/cancel", endpoint(async (req,res) => {
    const result = await orders.lookup(req.body,req.ip,true);
    if (result.locked) return sendError(res,429,"LOOKUP_LIMITED","Tra cứu tạm khóa 15 phút sau nhiều lần thử sai.");
    if (!result.order) return sendError(res,404,"LOOKUP_FAILED","Không tìm thấy đơn hàng phù hợp.");
    res.json({ data:await fulfillment.update(result.order.code,{ action:"cancelled",reason:req.body.reason },"guest") });
  }));

  router.post("/admin/login", (req, res) => {
    if (!expectedPassword) {
      return sendError(res, 503, "ADMIN_NOT_CONFIGURED", "Đăng nhập quản trị bằng mật khẩu riêng chưa được cấu hình. Hãy dùng tài khoản Lenly có quyền quản trị.");
    }
    const now = Date.now();
    const supplied = req.body?.password;
    const valid = typeof supplied === "string" && supplied.length <= 256
      && timingSafeEqual(expectedPassword, passwordHash(supplied));
    if (!valid) {
      // Làm chậm phản hồi sai mà không khóa người dùng chung IP.
      return setTimeout(() => {
        if (!res.destroyed) sendError(res, 401, "LOGIN_FAILED", "Mật khẩu quản trị không đúng.");
      }, 750);
    }
    const { token: previous } = sessionFrom(req);
    sessions.delete(previous);
    const token = randomBytes(32).toString("hex");
    sessions.set(token, { name: adminName, expires: now + sessionAge });
    res.cookie("lenly_admin", token, {
      httpOnly: true, sameSite: "strict", maxAge: sessionAge, path: "/api/order-flow/admin",
      secure: req.secure || process.env.M3_SECURE_COOKIES === "1",
    });
    res.json({ data: { name: adminName } });
  });

  router.get("/admin/access",requireAdmin,(req,res)=>{
    res.set("Cache-Control","no-store").json({data:{sections:req.allowedSections ?? null}});
  });

  router.post("/admin/logout", requireAdmin, endpoint(async (req, res) => {
    const clearAccount = !!req.allowedSections || (await accounts.current(req))?.role === "admin";
    if (clearAccount) await accounts.clear(req,res);
    sessions.delete(sessionFrom(req).token);
    res.clearCookie("lenly_admin", {
      httpOnly: true, sameSite: "strict", path: "/api/order-flow/admin",
      secure: req.secure || process.env.M3_SECURE_COOKIES === "1",
    });
    res.json({ data: { signedOut: true, clearAccount } });
  }));

  router.post("/admin/orders/quote",requireAdmin,endpoint(async(req,res)=>{
    res.json({data:await orders.quote({...req.body,paymentMethod:'cod'})});
  }));
  router.post("/admin/orders/new", requireAdmin, endpoint(async(req,res)=>{
    const data=await orders.create({...req.body,paymentMethod:'cod'},null);
    res.status(201).json({data});
  }));
  router.get("/admin/orders", requireAdmin, endpoint(async (req, res) => {
    res.json({ data: await orders.list(req.query) });
  }));

  router.get("/admin/orders/:code", requireAdmin, endpoint(async (req, res) => {
    if (!orderCodePattern.test(req.params.code)) {
      return sendError(res, 400, "INVALID_ORDER_CODE", "Mã đơn không đúng định dạng.");
    }
    res.json({ data: await orders.detail(req.params.code) });
  }));

  router.post("/admin/orders/:code/note",requireAdmin,endpoint(async(req,res)=>{
    const note=req.body?.note;
    if(typeof note!=='string'||note.length>1000)throw new OrderError(400,'NOTE_INVALID','Ghi chú tối đa 1.000 ký tự.');
    const saved=await pool.query("WITH changed AS (UPDATE cod_orders SET internal_note=$1 WHERE code=$2 RETURNING code) INSERT INTO shop_admin_events(actor,subject,event) SELECT $3,code,'note' FROM changed",[note.trim(),req.params.code,req.adminName]);
    if(!saved.rowCount)throw new OrderError(404,'ORDER_NOT_FOUND','Không tìm thấy đơn hàng.');
    res.json({data:{saved:true}});
  }));
  router.post("/admin/orders/:code/recipient",requireAdmin,endpoint(async(req,res)=>{
    res.json({data:await orders.changeRecipient(req.params.code,req.body,req.adminName)});
  }));

  router.post("/admin/orders/:code/confirm", requireAdmin, endpoint(async (req, res) => {
    if (!orderCodePattern.test(req.params.code)) {
      return sendError(res, 400, "INVALID_ORDER_CODE", "Mã đơn không đúng định dạng.");
    }
    res.json({ data: await orders.confirm(req.params.code, req.adminName) });
  }));

  addSupportRoutes(router, pool, { accounts, requireAdmin, endpoint, orders });
  const maintainCustom = addStoreRoutes(router, pool, accounts, requireAdmin, endpoint);
  addReviewRoutes(router, pool, orders, accounts, endpoint);
  const maintenanceTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, session] of sessions) {
      if (session.expires <= now) sessions.delete(key);
    }
    orders.maintain().catch(error => console.error("Bảo trì đơn COD:", error.code ?? error.name));
    maintainCustom().catch(error => console.error("Bảo trì đơn đặt làm:", error.code ?? error.name));
    pool.query("DELETE FROM shop_sessions WHERE expires_at < now()").catch(error => console.error(error.code ?? error.name));
  }, 60_000);
  maintenanceTimer.unref();
  return router;
}

module.exports = { createOrderRouter };
