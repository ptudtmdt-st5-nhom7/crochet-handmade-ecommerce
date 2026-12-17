const { OrderError } = require('../validators/order');
const { transaction } = require('../repositories/order.repository');
const { decodeImageAttachment } = require('../utils/image-attachment');

const uuidPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const messagePageSize = 100;
const readerKey = req => req.adminAccountId ? 'account:' + req.adminAccountId : 'studio:' + req.adminName;

function uuid(value) {
  if (typeof value !== 'string' || !uuidPattern.test(value)) {
    throw new OrderError(400, 'CHAT_ID_INVALID', 'Mã tin nhắn hoặc cuộc chat không hợp lệ.');
  }
  return value.toLowerCase();
}

function addSupportRoutes(router, pool, { accounts, requireAdmin, endpoint, orders }) {
  const customer = async req => {
    const account = await accounts.current(req);
    if (account?.role !== 'customer') {
      throw new OrderError(401, 'CUSTOMER_REQUIRED', 'Đăng nhập để chat với Lenly.');
    }
    return account;
  };
  const threadFields = `
    SELECT t.id, t.updated_at AS "updatedAt", a.display_name AS "customerName",
      p.id AS "productId", p.name AS "productName", o.code AS "orderCode"`;
  const threadJoins = `
    FROM support_threads t
    JOIN shop_accounts a ON a.id=t.customer_id
    LEFT JOIN products p ON p.id=t.product_id
    LEFT JOIN cod_orders o ON o.id=t.order_id AND o.account_id=t.customer_id`;

  async function list(accountId) {
    const { rows } = await pool.query(`${threadFields} ${threadJoins}
      WHERE t.customer_id=$1
      ORDER BY t.updated_at DESC, t.id`, [accountId]);
    return rows;
  }

  async function inbox(reader) {
    const { rows } = await pool.query(`${threadFields},
      left(COALESCE(NULLIF(latest.body, ''), CASE WHEN latest.sender_role IS NOT NULL THEN 'Ảnh đính kèm' END), 120)
        AS preview, latest.sender_role AS "previewRole",
      COALESCE(last_customer.id > COALESCE(seen.message_id, 0), false) AS unread
      ${threadJoins}
      LEFT JOIN support_staff_reads seen ON seen.thread_id=t.id AND seen.reader=$1
      LEFT JOIN LATERAL (
        SELECT body, sender_role FROM support_messages
        WHERE thread_id=t.id ORDER BY id DESC LIMIT 1
      ) latest ON true
      LEFT JOIN LATERAL (
        SELECT id FROM support_messages
        WHERE thread_id=t.id AND sender_role='customer' ORDER BY id DESC LIMIT 1
      ) last_customer ON true
      ORDER BY t.updated_at DESC, t.id`, [reader]);
    return rows;
  }

  async function conversation(req, accountId) {
    const id = uuid(req.params.id);
    const before = req.query.before ?? null;
    if (before !== null && (typeof before !== 'string' || !/^\d{1,18}$/.test(before))) {
      throw new OrderError(400, 'CHAT_CURSOR_INVALID', 'Mốc tin nhắn không hợp lệ.');
    }
    const { rows: [thread] } = await pool.query(`${threadFields},
      a.email AS "customerEmail", o.id AS "orderId", o.status AS "orderStatus",
      o.recipient, o.phone, o.address, concat_ws(', ', NULLIF(o.ward,''), NULLIF(o.district,''), NULLIF(o.province,'')) AS "deliveryArea",
      COALESCE(o.status IN ('pending','confirmed','preparing')
        AND (o.status<>'pending' OR o.expires_at>now()), false) AS "orderEditable"
      ${threadJoins} WHERE t.id=$1 AND ($2::bigint IS NULL OR t.customer_id=$2)`, [id, accountId]);
    if (!thread) throw new OrderError(404, 'CHAT_NOT_FOUND', 'Không tìm thấy cuộc chat.');
    const orderId = thread.orderId;
    delete thread.orderId;
    if (accountId !== null) {
      for (const field of ['customerEmail', 'orderStatus', 'recipient', 'phone', 'address', 'deliveryArea', 'orderEditable']) {
        delete thread[field];
      }
    } else if (orderId && before === null) {
      const { rows: items } = await pool.query(`
        SELECT product_name AS name, variant_name AS variant, quantity
        FROM cod_order_items WHERE order_id=$1 ORDER BY variant_id`, [orderId]);
      thread.orderItems = items;
    }
    const { rows } = await pool.query(`
      SELECT m.id::text, m.sender_role AS role, m.body, m.created_at AS "createdAt",
        i.message_id IS NOT NULL AS "hasImage"
      FROM support_messages m LEFT JOIN support_message_images i ON i.message_id=m.id
      WHERE m.thread_id=$1 AND ($2::bigint IS NULL OR m.id<$2)
      ORDER BY m.id DESC LIMIT $3`, [id, before, messagePageSize + 1]);
    const messages = rows.slice(0, messagePageSize).reverse();
    return { ...thread, messages, before: rows.length > messagePageSize ? messages[0].id : null };
  }

  async function send(req, account) {
    const id = uuid(req.params.id);
    const requestId = uuid(req.body?.requestId);
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    if (req.body?.image != null && !account) {
      throw new OrderError(400, 'CHAT_IMAGE_UNAVAILABLE', 'Ảnh trong cuộc chat được gửi từ tài khoản khách.');
    }
    const image = req.body?.image == null ? null : decodeImageAttachment(req.body.image, 2);
    if ((!body && !image) || body.length > 2000 || body.includes('\0')) {
      throw new OrderError(400, 'CHAT_BODY_INVALID', 'Nhập tối đa 2.000 ký tự hoặc đính kèm một ảnh.');
    }
    const actor = account ? 'account:' + account.id : req.adminName;
    await transaction(pool, async db => {
      async function getThread() {
        const { rows: [thread] } = await db.query(
          'SELECT id FROM support_threads WHERE id=$1 AND ($2::bigint IS NULL OR customer_id=$2) FOR UPDATE',
          [id, account?.id ?? null]);
        return thread;
      }
      let thread = await getThread();
      if (!thread && account) {
        const { productId, orderCode } = req.body;
        let product = null;
        let order = null;
        if (productId) {
          if (typeof productId !== 'string') throw new OrderError(400, 'CHAT_PRODUCT_INVALID', 'Sản phẩm không hợp lệ.');
          const result = await db.query('SELECT id FROM products WHERE id=$1 AND deleted_at IS NULL', [productId]);
          product = result.rows[0];
          if (!product) throw new OrderError(404, 'CHAT_PRODUCT_INVALID', 'Sản phẩm đã ngừng hỗ trợ.');
        }
        if (orderCode) {
          if (typeof orderCode !== 'string') throw new OrderError(400, 'CHAT_ORDER_INVALID', 'Đơn hàng không hợp lệ.');
          const result = await db.query('SELECT id FROM cod_orders WHERE code=$1 AND account_id=$2', [orderCode, account.id]);
          order = result.rows[0];
          if (!order) throw new OrderError(404, 'CHAT_ORDER_INVALID', 'Không tìm thấy đơn trong tài khoản này.');
        }
        await db.query(`
          INSERT INTO support_threads(id, customer_id, product_id, order_id)
          VALUES ($1,$2,$3,$4) ON CONFLICT(id) DO NOTHING`,
        [id, account.id, product?.id ?? null, order?.id ?? null]);
        thread = await getThread();
      }
      if (!thread) throw new OrderError(404, 'CHAT_NOT_FOUND', 'Không tìm thấy cuộc chat.');
      const inserted = await db.query(`
        INSERT INTO support_messages(thread_id, request_id, sender_role, sender_actor, body)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT(request_id) DO NOTHING RETURNING id`,
      [id, requestId, account ? 'customer' : 'staff', actor, body]);
      if (inserted.rowCount) {
        if (image) {
          await db.query('INSERT INTO support_message_images(message_id,mime,content) VALUES ($1,$2,$3)',
            [inserted.rows[0].id, image.mime, image.content]);
        }
        await db.query('UPDATE support_threads SET updated_at=now() WHERE id=$1', [id]);
      } else {
        const existing = await db.query(
          `SELECT 1 FROM support_messages m LEFT JOIN support_message_images i ON i.message_id=m.id
           WHERE m.request_id=$1 AND m.thread_id=$2 AND m.sender_actor=$3 AND m.body=$4
           AND i.mime IS NOT DISTINCT FROM $5::text AND i.content IS NOT DISTINCT FROM $6::bytea`,
          [requestId, id, actor, body, image?.mime ?? null, image?.content ?? null]);
        if (!existing.rowCount) throw new OrderError(409, 'CHAT_DUPLICATE', 'Mã gửi tin nhắn đã được sử dụng.');
      }
    });
    return { saved: true };
  }

  async function sendImage(req, res, accountId) {
    const id = uuid(req.params.id);
    const { messageId } = req.params;
    if (!/^[1-9]\d{0,17}$/.test(messageId)) {
      throw new OrderError(404, 'CHAT_IMAGE_NOT_FOUND', 'Không tìm thấy ảnh.');
    }
    const { rows: [image] } = await pool.query(`
      SELECT i.mime, i.content FROM support_message_images i
      JOIN support_messages m ON m.id=i.message_id
      JOIN support_threads t ON t.id=m.thread_id
      WHERE t.id=$1 AND m.id=$2 AND ($3::bigint IS NULL OR t.customer_id=$3)
    `, [id, messageId, accountId]);
    if (!image) throw new OrderError(404, 'CHAT_IMAGE_NOT_FOUND', 'Không tìm thấy ảnh.');
    res.set('X-Content-Type-Options', 'nosniff').type(image.mime).send(image.content);
  }

  const get = handler => endpoint(async (req, res) => res.json({ data: await handler(req) }));
  router.get('/support', get(async req => {
    const account = await customer(req);
    const { rows: customerOrders } = await pool.query(
      'SELECT code, created_at AS "createdAt" FROM cod_orders WHERE account_id=$1 ORDER BY id DESC',
      [account.id]);
    return { threads: await list(account.id), orders: customerOrders };
  }));
  router.get('/support/:id/images/:messageId', endpoint(async (req, res) => sendImage(req, res, (await customer(req)).id)));
  router.get('/support/:id', get(async req => conversation(req, (await customer(req)).id)));
  router.post('/support/:id', get(async req => send(req, await customer(req))));
  router.get('/admin/support', requireAdmin, get(req => inbox(readerKey(req))));
  router.post('/admin/support/:id/read', requireAdmin, get(async req => {
    const id = uuid(req.params.id);
    const messageId = req.body?.messageId;
    if (typeof messageId !== 'string' || !/^[1-9]\d{0,17}$/.test(messageId)) {
      throw new OrderError(400, 'CHAT_CURSOR_INVALID', 'Mốc tin nhắn không hợp lệ.');
    }
    const result = await pool.query(`
      INSERT INTO support_staff_reads(thread_id, reader, message_id)
      SELECT thread_id, $3, id FROM support_messages WHERE thread_id=$1 AND id=$2
      ON CONFLICT(thread_id, reader) DO UPDATE
      SET message_id=GREATEST(support_staff_reads.message_id, EXCLUDED.message_id)
    `, [id, messageId, readerKey(req)]);
    if (!result.rowCount) throw new OrderError(404, 'CHAT_NOT_FOUND', 'Không tìm thấy tin nhắn trong cuộc chat.');
    return { saved: true };
  }));
  router.get('/admin/support/:id/images/:messageId', requireAdmin, endpoint((req, res) => sendImage(req, res, null)));
  router.get('/admin/support/:id', requireAdmin, get(req => conversation(req, null)));
  router.post('/admin/support/:id', requireAdmin, get(req => send(req, null)));
  router.post('/admin/support/:id/recipient', requireAdmin, get(async req => {
    if (req.body?.confirmed !== true) {
      throw new OrderError(400, 'CHAT_CONFIRM_REQUIRED', 'Xác nhận trước khi cập nhật người nhận.');
    }
    const id = uuid(req.params.id);
    const { rows: [order] } = await pool.query(`
      SELECT o.code FROM support_threads t JOIN cod_orders o
      ON o.id=t.order_id AND o.account_id=t.customer_id WHERE t.id=$1`, [id]);
    if (!order) throw new OrderError(404, 'CHAT_ORDER_INVALID', 'Cuộc chat chưa gắn với đơn hàng.');
    return orders.changeRecipient(order.code, req.body, req.adminName, id);
  }));
}

module.exports = { addSupportRoutes };
