const { findProducts } = require('../repositories/product.repository');

async function getCatalog(pool, id) {
  const rows = await findProducts(pool, id);
  return id ? rows[0] : rows;
}
module.exports = { getCatalog };
