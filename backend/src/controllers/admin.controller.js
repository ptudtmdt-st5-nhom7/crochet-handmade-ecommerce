module.exports = function adminController(admin) {
  return {
    list: req=>admin.list(req.params.section,req.query.q,req.query),
    removeCategory: req=>admin.removeCategory(req.body,req.adminName),
    removeProduct: req=>admin.removeProduct(req.body,req.adminName),
    removePromotion: req=>admin.removePromotion(req.body,req.adminName),
    save: req=>admin.save(req.params.section,req.body,req.adminName)
  };
}
