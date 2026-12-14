const { availabilityJoin, availableStock } = require("../services/inventory");
const { activeProductPromotions } = require("../services/pricing");
// Câu truy vấn dùng chung cho danh sách và chi tiết sản phẩm.
// Chỉ lấy sản phẩm và biến thể đang bán.
const productQuery = `
  SELECT
    p.id,
    p.name,
    c.id AS category,
    c.name AS "categoryLabel",
    p.description,
    p.image,
    p.material,
    p.custom_enabled AS "customEnabled",
    COALESCE(promo.percent, 0) AS "promotionPercent",

    COALESCE(
      json_agg(
        json_build_object(
          'id', pv.id,
          'name', pv.name,
          'color', pv.color,
          'size', pv.size,
          'price', pv.price,
          'stockQuantity', ${availableStock}
        )
        ORDER BY pv.id
      ) FILTER (WHERE pv.id IS NOT NULL),
      '[]'::json
    ) AS variants

  FROM products p

  INNER JOIN categories c
    ON c.id = p.category_id

  INNER JOIN product_variants pv
    ON pv.product_id = p.id
    AND pv.is_active = TRUE
  LEFT JOIN (${activeProductPromotions}) promo ON promo.product_id = p.id

  ${availabilityJoin}

  WHERE p.is_active = TRUE
`;


const group = ' GROUP BY p.id, c.id, promo.percent';
async function findProducts(pool, id) {
  const filter = id ? ' AND p.id = $1' : '';
  const result = await pool.query(productQuery + filter + group + ' ORDER BY p.display_order, p.id', id ? [id] : []);
  return result.rows;
}
module.exports = { findProducts };
