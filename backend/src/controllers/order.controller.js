const { OrderError } = require('../validators/order');
const { availablePayments } = require('../services/payments');
module.exports = function orderController(accounts, orders) {
  async function requireCheckoutAccount(req) {
    const account = await accounts.current(req);
    if (!account) throw new OrderError(401, "CUSTOMER_REQUIRED", "Vui lòng đăng nhập để thanh toán.");
    if (account.role !== "customer") {
      throw new OrderError(403, "CUSTOMER_REQUIRED", "Vui lòng dùng tài khoản khách hàng để thanh toán.");
    }
    if (req.body?.checkoutAccountId != null && String(req.body.checkoutAccountId) !== String(account.id)) {
      throw new OrderError(409, "ACCOUNT_CHANGED", "Tài khoản đã thay đổi. Vui lòng tải lại trang đặt hàng.");
    }
    return account;
  }

  async function quote(req, res) {
    await requireCheckoutAccount(req);
    res.json({ data: await orders.quote(req.body) });
  }

  async function create(req, res) {
    const account = await requireCheckoutAccount(req);
    if (req.body?.paymentMethod === "sandbox" && !availablePayments().enabled) {
      throw new OrderError(503, "PAYMENT_UNAVAILABLE", "Thanh toán thử nghiệm chưa có cấu hình.");
    }
    res.status(201).json({ data: await orders.create(req.body, account) });
  }

  return { quote, create };
}
