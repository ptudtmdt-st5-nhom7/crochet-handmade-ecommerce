const express = require("express");
const { createAdmin } = require("../services/admin");
const { createCustom } = require("../services/custom");
const { createFulfillment } = require("../services/fulfillment");
const { createPayments, availablePayments } = require("../services/payments");
const { OrderError, orderCodePattern } = require("../validators/order");

function addStoreRoutes(router, pool, accounts, requireAdmin, endpoint) {
  const admin = createAdmin(pool);
  const custom = createCustom(pool);
  const fulfillment = createFulfillment(pool);
  const payments = createPayments(pool);
  const acceptsNewRequests = process.env.M4_CUSTOM_ORDERS_ONLINE === "1";
  const parseAttachments = express.json({ limit:"21mb" });
  const response = (handler, status = 200) => endpoint(async (req,res) => {
    const data = await handler(req,res);
    res.status(status).json({ data });
  });
  const requireCustomer = require('../middlewares/auth')(accounts, endpoint);
  function attachment(allowAdmin = false) {
    return endpoint(async (req,res) => {
      const image = await custom.attachment(req.params.id, req.params.imageId, allowAdmin ? null : req.account);
      res.set("X-Content-Type-Options","nosniff").type(image.mime).send(image.content);
    });
  }
  function readyCode(req) {
    if (!orderCodePattern.test(req.params.code)) throw new OrderError(404,"ORDER_NOT_FOUND","Không tìm thấy đơn.");
    return req.params.code;
  }

  const accountController = require('../controllers/account.controller')(accounts, fulfillment, readyCode);
  const adminController = require('../controllers/admin.controller')(admin);
  router.post("/account/register", response(accountController.register,201));
  router.post("/account/forgot-password", response(accounts.recovery.request));
  router.post("/account/reset-password", response(accounts.recovery.reset));
  router.post("/account/login", response(accountController.login));
  router.post("/account/logout",response(accountController.logout));
  router.get("/account",requireCustomer,response(accountController.current));
  router.post("/account/profile",requireCustomer,response(accountController.profile));
  router.post("/account/password",requireCustomer,response(accountController.password));
  router.get("/account/addresses",requireCustomer,response(accountController.addresses));
  router.post("/account/addresses",requireCustomer,response(accountController.saveAddress,201));
  router.post("/account/addresses/remove",requireCustomer,response(accountController.removeAddress));
  router.get("/account/orders",requireCustomer,response(accountController.history));
  router.post("/account/orders/:code/cancel",requireCustomer,response(accountController.cancelOrder));

  router.get("/custom/config",response(()=>({ acceptsNewRequests })));
  router.get("/custom/templates",response(()=>custom.templates()));
  router.get("/custom/requests",requireCustomer,response(req=>custom.list(req.account)));
  router.post("/custom/requests",requireCustomer,parseAttachments,response(req=>{
    if (!acceptsNewRequests) {
      throw new OrderError(403,"CUSTOM_ORDER_CONTACT_ONLY","Lenly nhận yêu cầu đặt làm qua Zalo.");
    }
    return custom.create(req.account,req.body);
  },201));
  router.get("/custom/requests/:id",requireCustomer,response(req=>custom.detail(req.params.id,req.account)));
  router.get("/custom/requests/:id/images/:imageId",requireCustomer,attachment());
  router.post("/custom/requests/:id/revise",requireCustomer,parseAttachments,response(req=>custom.revise(req.account,req.params.id,req.body)));
  router.post("/custom/requests/:id/decision",requireCustomer,response(req=>custom.decide(req.account,req.params.id,req.body)));
  router.post("/custom/requests/:id/cancel",requireCustomer,response(req=>custom.progress(
    req.params.id,{ action:"cancelled",note:req.body.note },"customer:" + req.account.id,req.account)));

  router.get("/payments/config",response(availablePayments));
  router.get("/payments/result",requireCustomer,response((req,res)=>{
    res.set("Cache-Control","no-store");
    return payments.result(req.query.id,req.account);
  }));
  router.post("/payments/reconcile",requireCustomer,response(req=>
    payments.reconcile(req.body?.id,req.account,req.socket.localAddress)));
  router.post("/payments/start",response(async req=>payments.start(req.body,await accounts.current(req),req.ip)));
  router.post("/payments/demo",response(req=>payments.demo(req.body)));
  router.get("/payments/vnpay/ipn",endpoint(async (req,res)=>res.json(await payments.ipn(req.query))));

  router.post("/admin/custom/new",requireAdmin,response(async req=>{
    const {rows:[account]}=await pool.query("SELECT id,email FROM shop_accounts WHERE active AND email=lower($1) AND role='customer'",[String(req.body.email||'').trim()]);
    if(!account)throw new OrderError(400,'ACCOUNT_REQUIRED','Cần email của tài khoản khách hàng đang hoạt động.');
    return custom.create(account,{...req.body,kind:'F13',images:[]},req.adminName);
  },201));
  router.get("/admin/custom",requireAdmin,response(()=>custom.list()));
  router.get("/admin/custom/:id",requireAdmin,response(req=>custom.detail(req.params.id)));
  router.get("/admin/custom/:id/images/:imageId",requireAdmin,attachment(true));
  router.post("/admin/custom/:id/review",requireAdmin,response(req=>custom.review(req.params.id,req.body,req.adminName)));
  router.post("/admin/custom/:id/progress",requireAdmin,response(req=>custom.progress(req.params.id,req.body,req.adminName)));
  router.post("/admin/orders/:code/status",requireAdmin,response(req=>fulfillment.update(readyCode(req),req.body,req.adminName)));
  router.get("/admin/manage/:section",requireAdmin,response(adminController.list));
  router.post("/admin/manage/categories/remove",requireAdmin,response(adminController.removeCategory));
  router.post("/admin/manage/products/remove",requireAdmin,response(adminController.removeProduct));
  router.post("/admin/manage/promotions/remove",requireAdmin,response(adminController.removePromotion));
  router.post("/admin/manage/:section",requireAdmin,response(adminController.save));
  return custom.maintain;
}

module.exports = { addStoreRoutes };
