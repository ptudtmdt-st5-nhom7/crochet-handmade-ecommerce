const { eligibleOrder } = require('../repositories/review.repository');
const { OrderError, cleanText, orderCodePattern } = require("../validators/order");

// Keep contact details and shipping recipient names out of public reviews.
function reviewerName(value) {
  const name = cleanText(value).normalize('NFC');
  if (!/^\p{L}[\p{L}\p{M} '’-]*$/u.test(name)) return null;
  const parts = name.split(' ');
  return parts.length === 1 ? name : Array.from(parts[0])[0] + '. ' + parts.at(-1);
}

function productId(req) {
  const id = req.params.id;
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)) {
    throw new OrderError(400, "INVALID_PRODUCT", "Mã sản phẩm không hợp lệ.");
  }
  return id;
}

function requestedOrder(code) {
  if (code === undefined) return null;
  if (typeof code !== "string" || !orderCodePattern.test(code)) {
    throw new OrderError(400, "INVALID_ORDER_CODE", "Mã đơn không hợp lệ.");
  }
  return code;
}

function addReviewRoutes(router, pool, orders, accounts, endpoint) {
  router.get("/products/:id/reviews", endpoint(async (req, res) => {
    const id = productId(req);
    const code = requestedOrder(req.query.order);
    const account = await accounts.current(req);
    const { rows } = await pool.query(`
      SELECT a.display_name, a.studio_avatar, r.rating, r.comment, r.reply, r.created_at AS "createdAt",
        count(*) OVER ()::integer AS count, avg(rating) OVER ()::double precision AS average
      FROM product_reviews r
      JOIN cod_orders o ON o.id=r.order_id
      LEFT JOIN shop_accounts a ON a.id=o.account_id
      WHERE r.product_id = $1 AND r.visible
      ORDER BY r.created_at DESC, r.order_id DESC
      LIMIT 20
    `, [id]);
    const canReview = account?.role === "customer" &&
      (await pool.query(eligibleOrder, [id, account.id, null, code])).rowCount > 0;
    res.json({ data: {
      count: rows[0]?.count ?? 0,
      average: rows[0]?.average ?? null,
      reviews: rows.map(({ rating, comment, createdAt, reply, display_name, studio_avatar }) => ({ avatar: studio_avatar, reviewerName: reviewerName(display_name), rating, comment, createdAt, reply })),
      canReview,
    } });
  }));

  router.get("/products/:id/reviews/mine", endpoint(async (req, res) => {
    res.set("Cache-Control", "no-store");
    const id = productId(req);
    const code = requestedOrder(req.query.order);
    const account = await accounts.current(req);
    if (account?.role !== "customer") {
      return res.json({ data: { signedIn: false, canReview: false, review: null } });
    }
    const [eligible, own] = await Promise.all([
      pool.query(eligibleOrder, [id, account.id, null, code]),
      pool.query(`
        SELECT r.rating, r.comment, r.created_at AS "createdAt"
        FROM product_reviews r JOIN cod_orders o ON o.id = r.order_id
        WHERE r.product_id = $1 AND o.account_id = $2 AND ($3::text IS NULL OR o.code = $3)
        ORDER BY r.created_at DESC, r.order_id DESC
        LIMIT 1
      `, [id, account.id, code]),
    ]);
    res.json({ data: { signedIn: true, canReview: eligible.rowCount > 0, review: own.rows[0] ?? null } });
  }));

  router.post('/account/orders/:code/review-groups/:id',endpoint(async(req,res)=>{
    const account=await accounts.current(req);
    if(account?.role!=='customer')throw new OrderError(401,'CUSTOMER_REQUIRED','Vui lòng đăng nhập.');
    const rating=req.body?.rating, comment=cleanText(req.body?.comment);
    if(!Number.isInteger(rating)||rating<1||rating>5||(req.body?.comment != null && typeof req.body.comment !== 'string') || comment.length>500)
      throw new OrderError(400,'INVALID_REVIEW','Chọn từ 1 đến 5 sao. Nhận xét tối đa 500 ký tự.');
    const result=await pool.query(`UPDATE order_review_groups g SET rating=$4,comment=$5,created_at=now()
      FROM cod_orders o WHERE o.id=g.order_id AND o.account_id=$1 AND o.code=$2 AND o.status='completed'
      AND g.group_key=$3 AND g.rating IS NULL`,[account.id,requestedOrder(req.params.code),req.params.id,rating,comment]);
    if(!result.rowCount)throw new OrderError(409,'REVIEW_NOT_ELIGIBLE','Bộ này đã được đánh giá hoặc không thuộc đơn đã giao.');
    res.status(201).json({data:{saved:true}});
  }));
  router.post("/products/:id/reviews", endpoint(async (req, res) => {
    const id = productId(req);
    const rating = req.body?.rating;
    const comment = cleanText(req.body?.comment);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || (req.body?.comment != null && typeof req.body.comment !== 'string') || comment.length > 500) {
      throw new OrderError(400, "INVALID_REVIEW", "Chọn từ 1 đến 5 sao. Nhận xét tối đa 500 ký tự.");
    }

    let accountId = null;
    let guestCode = null;
    const orderCode = requestedOrder(req.body?.orderCode);
    if (req.body?.code !== undefined || req.body?.contact !== undefined) {
      const result = await orders.lookup(req.body, req.ip, true);
      if (result.locked) {
        throw new OrderError(429, "LOOKUP_LIMITED", "Tra cứu tạm khóa 15 phút sau nhiều lần thử sai.");
      }
      if (!result.order) {
        throw new OrderError(404, "LOOKUP_FAILED", "Không tìm thấy đơn khách vãng lai phù hợp.");
      }
      guestCode = result.order.code;
    } else {
      const account = await accounts.current(req);
      if (account?.role !== "customer") {
        throw new OrderError(401, "CUSTOMER_REQUIRED", "Đăng nhập hoặc sử dụng mã đơn khách vãng lai để đánh giá.");
      }
      accountId = account.id;
    }

    const result = await pool.query(`
      INSERT INTO product_reviews (order_id, product_id, rating, comment)
      SELECT id, $1, $5, $6 FROM (${eligibleOrder}) AS eligible
      ON CONFLICT (order_id, product_id) DO NOTHING
      RETURNING rating, comment, created_at AS "createdAt"
    `, [id, accountId, guestCode, orderCode, rating, comment]);
    if (!result.rowCount) {
      throw new OrderError(409, "REVIEW_NOT_ELIGIBLE", "Bạn chỉ có thể đánh giá sản phẩm trong đơn đã giao. Mỗi sản phẩm được đánh giá một lần cho mỗi đơn.");
    }
    res.status(201).json({ data: { saved: true, review: result.rows[0] } });
  }));
}

module.exports = { addReviewRoutes };
