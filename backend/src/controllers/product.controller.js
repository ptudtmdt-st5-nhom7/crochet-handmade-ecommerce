const { getCatalog } = require('../services/products');
const { sendError } = require('../utils/http');

function products(pool) {
  return async (req, res, next) => {
    const { id } = req.params;
    if (id !== undefined && !/^[A-Z]{2}-[0-9]{3}$/.test(id)) {
      return sendError(res, 400, 'INVALID_PRODUCT_ID', 'Mã sản phẩm không đúng định dạng.');
    }
    try {
      const data = await getCatalog(pool, id);
      if (!data) return sendError(res, 404, 'PRODUCT_NOT_FOUND', 'Không tìm thấy sản phẩm.');
      res.json({ data });
    } catch (error) {
      next(error);
    }
  };
}
module.exports = { products };
