const eligibleOrder = `
  SELECT o.id
  FROM cod_orders o
  WHERE o.status = 'completed'
    AND (o.account_id = $2 OR (o.account_id IS NULL AND o.code = $3))
    AND ($4::text IS NULL OR o.code = $4)
    AND EXISTS (
      SELECT 1 FROM review_single_items i
      JOIN product_variants v ON v.id = i.variant_id
      WHERE i.order_id = o.id AND v.product_id = $1
    )
    AND NOT EXISTS (
      SELECT 1 FROM product_reviews r WHERE r.order_id = o.id AND r.product_id = $1
    )
  ORDER BY o.id DESC
  LIMIT 1
`;

module.exports = { eligibleOrder };
