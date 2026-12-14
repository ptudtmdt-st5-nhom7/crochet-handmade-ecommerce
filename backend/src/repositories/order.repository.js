async function transaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function orderItems(db, id) {
  const result = await db.query(`
    SELECT variant_id AS "variantId", product_name AS "productName",
      variant_name AS "variantName", quantity, unit_price AS "unitPrice"
    FROM cod_order_items WHERE order_id = $1 ORDER BY variant_id
  `, [id]);
  return result.rows;
}

module.exports = { transaction, orderItems };
