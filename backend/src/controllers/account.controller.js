module.exports = function accountController(accounts, fulfillment, readyCode) {
  return {
    register: accounts.register,
    login: accounts.login,
    logout: async (req,res) => { await accounts.clear(req,res); return { signedOut:true }; },
    current: req=>req.account,
    profile: req=>accounts.profile(req.account,req.body),
    password: req=>accounts.changePassword(req.account,req),
    addresses: req=>accounts.addresses(req.account,req.query.recent === '1'),
    saveAddress: req=>accounts.address(req.account,req.body),
    removeAddress: req=>accounts.deleteAddress(req.account,req.body),
    history: req=>accounts.history(req.account),
    cancelOrder: req=>fulfillment.update(
    readyCode(req),{ action:"cancelled", reason:req.body.reason },"customer:" + req.account.id,req.account.id)
  };
}
