const { OrderError } = require('../validators/order');
module.exports = function customerAuth(accounts, endpoint) {
  const requireCustomer = (req,res,next) => endpoint(async () => {
    req.account = await accounts.current(req);
    if (!req.account) throw new OrderError(401,"CUSTOMER_REQUIRED","Vui lòng đăng nhập.");
    next();
  })(req,res);
  return requireCustomer;
}
