const { OrderError } = require('../validators/order');

// Mọi thao tác ghi đều khóa cùng một tài khoản trong giao dịch hiện tại.
async function lockBook(db, owner) {
  await db.query('SELECT id FROM shop_accounts WHERE id=$1 FOR UPDATE', [owner]);
}

async function makeDefault(db, owner, id) {
  await db.query('UPDATE shop_addresses SET is_default=false WHERE account_id=$1 AND is_default', [owner]);
  const result = await db.query(
    'UPDATE shop_addresses SET is_default=true WHERE account_id=$1 AND id=$2 RETURNING *', [owner, id]);
  if (!result.rowCount) throw new OrderError(404, 'ADDRESS_NOT_FOUND', 'Không tìm thấy địa chỉ.');
  return result.rows[0];
}

async function saveAddress(db, owner, {areaId, recipient, phone, address, id, makePrimary}) {
  await lockBook(db, owner);
  const values = [owner, areaId, recipient, phone, address];
  const existing = await db.query(`
    SELECT id FROM shop_addresses WHERE account_id=$1 AND area_id=$2
      AND lower(recipient)=lower($3) AND phone=$4 AND lower(address)=lower($5)
    ORDER BY is_default DESC, id LIMIT 1`, values);
  const duplicate = existing.rows[0];
  if (id && duplicate && String(duplicate.id)!==String(id)) {
    throw new OrderError(409, 'DUPLICATE_ADDRESS', 'Địa chỉ này đã có trong sổ.');
  }
  let result;
  if (id) {
    result = await db.query(`
      UPDATE shop_addresses SET area_id=$2, recipient=$3, phone=$4, address=$5
      WHERE account_id=$1 AND id=$6 AND EXISTS
        (SELECT 1 FROM cod_shipping_areas WHERE id=$2 AND is_active) RETURNING *`, [...values,id]);
  } else if (duplicate) {
    result = await db.query('SELECT * FROM shop_addresses WHERE account_id=$1 AND id=$2',[owner,duplicate.id]);
  } else {
    result = await db.query(`
      INSERT INTO shop_addresses(account_id,area_id,recipient,phone,address,is_default)
      SELECT $1::bigint,id,$3,$4,$5,NOT EXISTS (SELECT 1 FROM shop_addresses WHERE account_id=$1)
      FROM cod_shipping_areas WHERE id=$2 AND is_active RETURNING *`,values);
  }
  const row = result.rows[0];
  if (!row) throw new OrderError(400,'INVALID_ADDRESS','Không tìm thấy địa chỉ hoặc khu vực giao hàng.');
  return makePrimary && !row.is_default ? makeDefault(db,owner,row.id) : row;
}

async function removeAddress(db, owner, id) {
  await lockBook(db, owner);
  const result = await db.query('DELETE FROM shop_addresses WHERE id=$1 AND account_id=$2 RETURNING is_default',[id,owner]);
  if (!result.rowCount) throw new OrderError(404,'ADDRESS_NOT_FOUND','Không tìm thấy địa chỉ.');
  if (result.rows[0].is_default) {
    await db.query(`UPDATE shop_addresses SET is_default=true
      WHERE account_id=$1 AND id=(SELECT min(id) FROM shop_addresses WHERE account_id=$1)`,[owner]);
  }
  return { deleted: true };
}
module.exports = {lockBook, makeDefault, saveAddress, removeAddress};
