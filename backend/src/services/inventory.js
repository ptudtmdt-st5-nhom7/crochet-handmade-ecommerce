// Tồn vật lý là stock_quantity. Giữ tạm và cam kết được suy ra từ đơn COD.
const availabilityJoin = `
  LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(i.quantity), 0)::int AS occupied
    FROM cod_order_items i
    JOIN cod_orders o ON o.id = i.order_id
    WHERE i.variant_id = pv.id
      AND o.stock_issued_at IS NULL
      AND (o.status IN ('confirmed','preparing')
        OR (o.status IN ('pending','awaiting_payment') AND o.expires_at > now()))
  ) cod_stock ON TRUE
`;
const availableStock = "GREATEST(pv.stock_quantity - cod_stock.occupied, 0)";

// Khóa theo cùng thứ tự với lúc đặt hàng. Đọc lại tổng giữ sau khi lấy khóa.
async function checkReservedStock(db, { variantId = null, orderId = null, stock = null }) {
  const { OrderError } = require('../validators/order');
  const locked = await db.query(`SELECT id FROM product_variants
    WHERE id=$1 OR id IN (SELECT variant_id FROM cod_order_items WHERE order_id=$2)
    ORDER BY id FOR UPDATE`, [variantId, orderId]);
  if (!locked.rowCount) return;
  const { rows } = await db.query(`SELECT pv.id, cod_stock.occupied
    FROM product_variants pv ${availabilityJoin}
    WHERE pv.id = ANY($1::text[]) AND COALESCE($2::integer,pv.stock_quantity) < cod_stock.occupied`,
    [locked.rows.map(row => row.id), stock]);
  if (rows.length) {
    const { id, occupied } = rows[0];
    throw new OrderError(409,'STOCK_RESERVED',
      `${id} đang giữ ${occupied} sản phẩm cho các đơn chưa xuất kho. Kiểm tra đơn trước khi giảm tồn hoặc xuất hàng.`);
  }
}

module.exports = { availabilityJoin, availableStock, checkReservedStock };
