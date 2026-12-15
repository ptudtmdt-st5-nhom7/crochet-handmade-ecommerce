const { checkReservedStock, availabilityJoin, availableStock } = require('./inventory');
const { OrderError, cleanText, voucherCode } = require("../validators/order");
const { transaction } = require("../services/orders");
const { customGiftSetId } = require("../services/gifts");
const { settleRefund } = require("../services/refunds");

const keyPattern = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const money = value => Number.isInteger(value) && value >= 0 && value <= 100_000_000;
const invalid = message => new OrderError(400,"INVALID_ADMIN_DATA",message);

function text(value, max, required = false) {
  const clean = cleanText(value);
  if (clean.length > max || (required && !clean)) throw invalid("Vui lòng kiểm tra độ dài và các trường bắt buộc.");
  return clean;
}

function key(value) {
  if (typeof value !== "string" || !keyPattern.test(value)) throw invalid("Mã dữ liệu không hợp lệ.");
  return value;
}

function when(value, required = false) {
  if (!value && !required) return null;
  if (typeof value !== "string" || value.length > 30 || !Number.isFinite(Date.parse(value))) {
    throw invalid("Ngày giờ không hợp lệ.");
  }
  return new Date(value);
}

function createAdmin(pool) {
  // Financial reports recognize a completed order once, on its last completion event in Vietnam.
  const reporting = `WITH material_cost AS (
    SELECT product_id,sum(quantity*price) unit_cost FROM studio_materials GROUP BY product_id
  ), item_cost AS (
    SELECT i.order_id,CASE WHEN count(*)=count(m.unit_cost) THEN round(sum(i.quantity*m.unit_cost*coalesce(substring(v.id from '-ROLL-([0-9]+)$')::numeric/5,1))) END estimated
    FROM cod_order_items i JOIN product_variants v ON v.id=i.variant_id
    LEFT JOIN material_cost m ON m.product_id=v.product_id GROUP BY i.order_id
  ), recognized AS (
    SELECT o.code id,o.account_id,o.status,o.paid_amount,o.cost_amount,o.payment_method method,
      (coalesce(CASE WHEN o.status='completed' THEN (SELECT max(e.occurred_at) FROM cod_order_events e WHERE e.order_id=o.id AND e.event='completed') END,o.created_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day,
      coalesce(o.estimated_cost,c.estimated) AS estimate
    FROM cod_orders o LEFT JOIN item_cost c ON c.order_id=o.id
    UNION ALL
    SELECT o.request_id::text,r.account_id,o.status,o.paid_amount,o.cost_amount,'custom',
      (coalesce(CASE WHEN o.status='completed' THEN (SELECT max(e.occurred_at) FROM custom_events e WHERE e.request_id=o.request_id AND e.event='completed') END,r.created_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date,
      coalesce(o.estimated_cost,round(cm.unit_cost*r.quantity))
    FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id
    LEFT JOIN product_variants cv ON cv.id=r.details->'variant'->>'id'
    LEFT JOIN material_cost cm ON cm.product_id=cv.product_id
  ) `;
  const daily = `, sold AS (
    SELECT day,sum(paid_amount) revenue,sum(cost_amount) cost,count(*) FILTER(WHERE cost_amount IS NULL) missing,count(*) completed
    FROM recognized WHERE status='completed' GROUP BY day
  ), spent AS (
    SELECT spent_on AS day,sum(amount) expense FROM studio_expenses WHERE paid AND NOT voided GROUP BY spent_on
  ), recognized_days AS (
    SELECT day,coalesce(revenue,0) revenue,coalesce(cost,0) cost,coalesce(expense,0) expense,coalesce(missing,0) missing,coalesce(completed,0) completed
    FROM sold FULL JOIN spent USING(day)
  ), `;


  async function list(section, query = "", filters = {}) {
    if(section==='settings')return (await pool.query('SELECT * FROM studio_settings ORDER BY id')).rows;
    if(section==='history')return (await pool.query(`SELECT actor,subject,event,occurred_at FROM shop_admin_events
      UNION ALL SELECT e.actor,o.code,e.event,e.occurred_at FROM cod_order_events e JOIN cod_orders o ON o.id=e.order_id
      ORDER BY occurred_at DESC LIMIT 1000`)).rows;
    if(section==='materials')return (await pool.query('SELECT m.*,p.name,p.image FROM studio_materials m JOIN products p ON p.id=m.product_id WHERE p.deleted_at IS NULL ORDER BY p.name,m.id')).rows;
    if(section==='stockReport')return (await pool.query(`WITH costs AS (SELECT product_id,sum(price*quantity) AS cost FROM studio_materials GROUP BY product_id)
      SELECT p.id,p.name,p.image,sum(${availableStock}) AS available,round(sum((${availableStock})*c.cost*coalesce(substring(pv.id from '-ROLL-([0-9]+)$')::numeric/5,1))) inventory_value,c.cost FROM product_variants pv ${availabilityJoin}
      JOIN products p ON p.id=pv.product_id LEFT JOIN costs c ON c.product_id=p.id WHERE p.deleted_at IS NULL AND pv.is_active GROUP BY p.id,c.cost ORDER BY p.display_order`)).rows;
    if(['salesReport','buyerReport'].includes(section)){
      const params=[filters.from,filters.to];
      if(params.some(v=>!/^\d{4}-\d{2}-\d{2}$/.test(v))||params[0]>params[1]) throw invalid('Kỳ báo cáo không hợp lệ.');
      const sql=section==='buyerReport'?reporting+`SELECT a.studio_avatar,a.display_name,a.email,count(*) purchases,sum(o.paid_amount) spent FROM recognized o
        JOIN shop_accounts a ON a.id=o.account_id WHERE o.status='completed' AND o.day BETWEEN $1 AND $2 GROUP BY a.id,a.display_name,a.email,a.studio_avatar ORDER BY spent DESC`:
        reporting+`, lines AS (SELECT i.product_name name,v.product_id,i.quantity,i.unit_price*i.quantity amount,o.subtotal,coalesce(rec.cost_amount,rec.estimate) cost_amount,o.product_discount+o.voucher_discount discount
        FROM cod_orders o JOIN recognized rec ON rec.id=o.code JOIN cod_order_items i ON i.order_id=o.id JOIN product_variants v ON v.id=i.variant_id
        WHERE o.status='completed' AND rec.day BETWEEN $1 AND $2)
        SELECT l.product_id,p.name,p.image,sum(quantity) sold,sum(amount) revenue,
        CASE WHEN count(*)=count(cost_amount) AND min(subtotal)>0 THEN round(sum(amount-(cost_amount+discount)*amount::numeric/subtotal)) END profit
        FROM lines l JOIN products p ON p.id=l.product_id GROUP BY l.product_id,p.name,p.image ORDER BY sold DESC`;
      return (await pool.query(sql,params)).rows;
    }
    if(section==='areaRates')return (await pool.query("SELECT a.id,a.province,r.fee FROM cod_shipping_areas a LEFT JOIN studio_area_rates r ON r.area_id=a.id WHERE a.is_active AND a.id LIKE 'province-%' ORDER BY a.province")).rows;
    if (section === "shipping") {
      const { rows } = await pool.query("SELECT region,fee FROM shop_shipping_rates");
      return Object.fromEntries(rows.map(({region,fee})=>[region,fee]));
    }
    if (section === "products" || section === "variants") {
      const {from=null,to=null}=filters;
      if (![from,to].every(v=>v===null || (typeof v==='string' && /^\d{4}-\d\d-\d\d$/.test(v)
          && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0,10)===v)) || (from && to && from>to)) {
        throw invalid("Khoảng thời gian bán không hợp lệ.");
      }
      const catalog = reporting+`, sales AS (
          SELECT i.variant_id,sum(i.quantity)::int AS sold FROM cod_order_items i JOIN cod_orders o ON o.id=i.order_id
          JOIN recognized rec ON rec.id=o.code WHERE o.status='completed' AND ($1::date IS NULL OR rec.day >= $1) AND ($2::date IS NULL OR rec.day <= $2)
          GROUP BY i.variant_id
        ), inventory AS (
          SELECT pv.*,cod_stock.occupied AS reserved,${availableStock} AS available,coalesce(s.sold,0) AS sold
          FROM product_variants pv ${availabilityJoin}
          LEFT JOIN sales s ON s.variant_id=pv.id
        ) `;
      const result=await pool.query(catalog+(section==="products" ? `
          SELECT p.*,c.name AS category_name,min(v.price) AS min_price,max(v.price) AS max_price,
            coalesce(sum(v.available) FILTER(WHERE v.is_active),0)::int AS available,coalesce(sum(v.sold),0)::int AS sold
          FROM products p LEFT JOIN inventory v ON v.product_id=p.id JOIN categories c ON c.id=p.category_id
          WHERE p.deleted_at IS NULL GROUP BY p.id,c.name ORDER BY p.display_order,p.id` : `
          SELECT v.*,p.name AS product_name,p.image,c.name AS category_name FROM inventory v JOIN products p ON p.id=v.product_id JOIN categories c ON c.id=p.category_id
          WHERE p.deleted_at IS NULL ORDER BY p.display_order,p.id,v.id`),[from,to]);
      return result.rows;
    }

    const sql = {
      reviews:`SELECT r.order_id,r.product_id,r.rating,r.comment,r.created_at,r.visible,r.reply,p.name,p.image,o.code,o.recipient,(SELECT studio_avatar FROM shop_accounts WHERE id=o.account_id) AS studio_avatar,false AS grouped
          FROM product_reviews r JOIN products p ON p.id=r.product_id JOIN cod_orders o ON o.id=r.order_id
          UNION ALL SELECT g.order_id,g.group_key,g.rating,g.comment,g.created_at,g.visible,g.reply,g.name,g.image,o.code,o.recipient,(SELECT studio_avatar FROM shop_accounts WHERE id=o.account_id) AS studio_avatar,true
          FROM order_review_groups g JOIN cod_orders o ON o.id=g.order_id WHERE g.rating IS NOT NULL
          ORDER BY created_at DESC,order_id DESC`,
      costs:reporting+`SELECT id,day::text,paid_amount,cost_amount,estimate FROM recognized
        WHERE status='completed' ORDER BY cost_amount IS NOT NULL,day DESC,id`,
      expenses:`SELECT id,title,category,amount,spent_on::text,paid FROM studio_expenses
        WHERE NOT voided ORDER BY spent_on DESC,id DESC`,
      cash:reporting+`, receipts AS (
        SELECT coalesce(o.code,p.custom_request_id::text) id,p.amount,p.kind,p.provider,
          (coalesce(e.occurred_at,c.occurred_at,p.created_at) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day
        FROM shop_payments p LEFT JOIN cod_orders o ON o.id=p.cod_order_id
        LEFT JOIN cod_order_events e ON e.order_id=p.cod_order_id AND e.actor='payment' AND e.details->>'id'=p.id::text
        LEFT JOIN custom_events c ON c.request_id=p.custom_request_id AND c.actor='payment' AND c.details->>'id'=p.id::text
        WHERE p.status='paid'
      ) SELECT * FROM (
        SELECT id,day::text,provider method,amount,CASE WHEN kind='ready' THEN 'receipt' ELSE kind END AS kind,provider='demo' AS simulated FROM receipts
        UNION ALL
        SELECT s.id,s.day::text,s.method,(s.paid_amount-coalesce(t.online,0))::int,'receipt',false
        FROM recognized s LEFT JOIN (SELECT id,sum(amount) online FROM receipts GROUP BY id) t USING(id)
        WHERE s.paid_amount>coalesce(t.online,0)
        UNION ALL
        SELECT coalesce(o.code,r.custom_request_id::text),(r.handled_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text,
               r.method,-r.amount,'refund',EXISTS(SELECT 1 FROM shop_payments p WHERE p.id=r.payment_id AND p.provider='demo') FROM shop_refunds r LEFT JOIN cod_orders o ON o.id=r.cod_order_id WHERE r.status='refunded'
        UNION ALL
        SELECT title,spent_on::text,category,-amount,'expense',false FROM studio_expenses WHERE paid AND NOT voided
        UNION ALL SELECT id::text||' / '||title,day::text,method,amount,'manual',false FROM studio_cash WHERE NOT voided
        ) ledger ORDER BY day DESC,id`,
      categories:`SELECT c.*, count(p.id)::int AS product_count,
        (array_agg(p.id ORDER BY p.display_order,p.id))[1] AS image_product_id,
        (array_agg(p.image ORDER BY p.display_order,p.id))[1] AS image
        FROM categories c LEFT JOIN products p ON p.category_id=c.id AND p.deleted_at IS NULL GROUP BY c.id ORDER BY c.id`,
      gifts:"SELECT g.*,(SELECT p.image FROM gift_set_variants gv JOIN product_variants pv ON pv.id=gv.variant_id JOIN products p ON p.id=pv.product_id WHERE gv.gift_set_id=g.id ORDER BY gv.default_quantity DESC,gv.variant_id LIMIT 1) AS image,coalesce(jsonb_agg(jsonb_build_object('variantId',v.variant_id,'quantity',v.default_quantity)) "
        + "FILTER (WHERE v.variant_id IS NOT NULL),'[]') AS items FROM gift_sets g LEFT JOIN gift_set_variants v "
        + "ON v.gift_set_id=g.id GROUP BY g.id ORDER BY g.id",
      users:`WITH purchases AS (
        SELECT account_id,paid_amount FROM cod_orders WHERE status='completed'
        UNION ALL
        SELECT r.account_id,o.paid_amount FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id WHERE o.status='completed'
      ), totals AS (
        SELECT account_id,count(*)::int AS purchases,sum(paid_amount) AS spent FROM purchases GROUP BY account_id
      )
      SELECT a.id,a.email,a.phone,a.studio_avatar,a.display_name,a.role,a.staff_role,a.active,
        EXISTS(SELECT 1 FROM shop_sessions s WHERE s.account_id=a.id AND expires_at>now()) AS signed_in,
        coalesce(t.purchases,0) AS purchases,coalesce(t.spent,0) AS spent
      FROM shop_accounts a LEFT JOIN totals t ON t.account_id=a.id
      WHERE position(lower($1) IN lower(concat_ws(' ',a.id,a.email,a.phone,a.display_name)))>0 ORDER BY a.id DESC`,
      vouchers:"SELECT v.*,(SELECT count(*)::int FROM cod_orders o WHERE o.voucher_code=v.code AND o.voucher_released_at IS NULL AND (o.status NOT IN ('pending','awaiting_payment') OR o.expires_at>now())) AS used FROM shop_vouchers v ORDER BY v.code",
      promotions:"SELECT * FROM shop_promotions ORDER BY id DESC",
      refunds:"SELECT r.*,o.code FROM shop_refunds r LEFT JOIN cod_orders o ON o.id=r.cod_order_id ORDER BY r.id DESC LIMIT 100",
    }[section];
    if (section === "dashboard") {
      const from = filters.from || null;
      const to = filters.to || null;
      const validDate = value => value == null || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
        && Number.isFinite(Date.parse(value + "T00:00:00Z"))
        && new Date(value + "T00:00:00Z").toISOString().slice(0,10) === value);
      if (!validDate(from) || !validDate(to) || (from && to && from > to)) {
        throw new OrderError(400,"INVALID_DATE_RANGE","Khoảng thời gian thống kê không hợp lệ.");
      }
      const result = await pool.query(
        reporting + daily + "totals AS (SELECT "
        + "(SELECT coalesce(sum(paid_amount),0) FROM cod_orders WHERE status NOT IN ('cancelled','expired') "
        + "AND ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS ready_revenue, "
        + "(SELECT coalesce(sum(o.paid_amount),0) FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id "
        + "WHERE o.status NOT IN ('cancelled') AND ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS custom_revenue, "
        + "(SELECT coalesce(sum(subtotal+shipping_fee-product_discount-voucher_discount+redelivery_fee),0) FROM cod_orders "
        + "WHERE status NOT IN ('cancelled','expired') AND ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) "
        + "+ (SELECT coalesce(sum(q.subtotal+q.shipping_fee),0) FROM custom_orders o "
        + "JOIN custom_requests r ON r.id=o.request_id JOIN custom_quotes q ON q.request_id=o.request_id AND q.version=o.quote_version "
        + "WHERE o.status <> 'cancelled' AND ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS order_value, "
        + "(SELECT count(*) FROM cod_orders WHERE status='cancelled' "
        + "AND ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) "
        + "+ (SELECT count(*) FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id WHERE o.status='cancelled' "
        + "AND ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS cancelled_orders, "
        + "(SELECT count(*) FROM cod_orders WHERE ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS ready_orders, "
        + "(SELECT count(*) FROM custom_orders o JOIN custom_requests r ON r.id=o.request_id "
        + "WHERE ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS custom_orders, "
        + "EXISTS (SELECT 1 FROM custom_requests) AS has_custom_requests, "
        + "(SELECT count(*) FROM shop_accounts WHERE role='customer' "
        + "AND ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS customers, "
        + "(SELECT coalesce(sum(i.quantity),0) FROM cod_order_items i JOIN cod_orders o ON o.id=i.order_id "
        + "WHERE o.status IN ('confirmed','preparing') AND ($1::date IS NULL OR o.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR o.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS waiting_ready, "
        + "(SELECT coalesce(sum(r.quantity),0) FROM custom_requests r JOIN custom_orders o ON o.request_id=r.id "
        + "WHERE o.status='packed' AND ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))) AS waiting_custom) "
        + "SELECT *, (SELECT count(DISTINCT account_id) FROM recognized WHERE status='completed' "
        + "AND ($1::date IS NULL OR day>=$1) AND ($2::date IS NULL OR day<=$2)) AS buyers,ready_revenue+custom_revenue AS revenue, ready_orders+custom_orders AS orders, "
        + "coalesce((SELECT json_agg(p) FROM (SELECT p.id,p.name AS product_name,p.image,sum(i.quantity)::int AS quantity FROM cod_order_items i "
        + "JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id "
        + "JOIN cod_orders o ON o.id=i.order_id JOIN recognized rec ON rec.id=o.code WHERE o.status='completed' AND ($1::date IS NULL OR rec.day >= $1) AND ($2::date IS NULL OR rec.day <= $2) "
        + "GROUP BY p.id ORDER BY quantity DESC,p.id LIMIT 5) p),'[]') AS best_sellers, "
        + "coalesce((SELECT json_object_agg(status, quantity) FROM (SELECT status,count(*) AS quantity FROM cod_orders "
        + "WHERE ($1::date IS NULL OR created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) GROUP BY status) ready),'{}') AS ready_status_counts, "
        + "coalesce((SELECT json_object_agg(status, quantity) FROM (SELECT o.status,count(*) AS quantity FROM custom_orders o "
        + "JOIN custom_requests r ON r.id=o.request_id WHERE ($1::date IS NULL OR r.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) "
        + "AND ($2::date IS NULL OR r.created_at < (($2::date + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')) GROUP BY o.status) custom),'{}') AS custom_status_counts "
        + ", coalesce((SELECT json_agg(to_jsonb(d) || jsonb_build_object('pending',coalesce(p.items,'[]'::jsonb)) ORDER BY d.day) FROM recognized_days d "
        + "LEFT JOIN (SELECT day,jsonb_agg(jsonb_build_object('id',id,'amount',paid_amount,'estimate',estimate) ORDER BY id) items "
        + "FROM recognized WHERE status='completed' AND cost_amount IS NULL "
        + "AND ($1::date IS NULL OR day >= $1) AND ($2::date IS NULL OR day <= $2) GROUP BY day) p USING(day) WHERE ($1::date IS NULL OR d.day >= $1) "
        + "AND ($2::date IS NULL OR d.day <= $2)), '[]') AS daily "
        + "FROM totals", [from,to]);
      return result.rows[0];
    }
    if (!sql || typeof sql !== "string") throw new OrderError(404,"ADMIN_SECTION_NOT_FOUND","Không tìm thấy khu vực quản lý.");
    return (await pool.query(sql, section === "users" ? [text(query,100)] : [])).rows;
  }

  async function save(section, body, actor) {
    const id = body?.id;
    const active = body?.isActive !== false;
    return transaction(pool, async db => {
      let result;
      if(section==='profiles'){
        const {emailValue,phoneValue}=require('../validators/order');
        const email=emailValue(body.email),phone=body.phone?phoneValue(body.phone):null;
        if(!email||email.endsWith('@admin.lenly.test')||(body.phone&&!phone)||!Number.isInteger(body.avatar)||body.avatar<0||body.avatar>7)throw invalid('Kiểm tra email, điện thoại và ảnh đại diện.');
        const params=[text(body.name,100,true),email,phone,body.avatar];
        result=id?await db.query("UPDATE shop_accounts SET display_name=$1,phone=$3,studio_avatar=$4 WHERE id=$5 AND email=$2 AND role='customer' AND staff_role IS NULL RETURNING id",[...params,id]):
          await db.query("INSERT INTO shop_accounts(display_name,email,phone,studio_avatar,password_hash) VALUES($1,$2,$3,$4,$5) RETURNING id",[...params,require('node:crypto').randomBytes(16).toString('hex')+':'+require('node:crypto').randomBytes(64).toString('hex')]);
      }else if(section==='settings'){
        const value=text(body.value,180,true);
        if(id==='email'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value))throw invalid('Email không hợp lệ.');
        result=await db.query("UPDATE studio_settings SET value=$2 WHERE id=$1 AND id IN ('name','email','address') RETURNING *",[id,value]);
      }else if(section==='materials'){
        if(body.remove===true)result=await db.query('DELETE FROM studio_materials WHERE id=$1 RETURNING id',[id]);
        else{
          if(!money(body.price)||!Number.isFinite(body.quantity)||body.quantity<0.01||body.quantity>100000)throw invalid('Kiểm tra định mức và đơn giá.');
          const params=[key(body.productId),text(body.material,120,true),body.quantity,text(body.unit,25,true),body.price];
          result=id?await db.query('UPDATE studio_materials SET product_id=$1,material=$2,quantity=$3,unit=$4,price=$5 WHERE id=$6 RETURNING *',[...params,id]):
            await db.query('INSERT INTO studio_materials(product_id,material,quantity,unit,price) VALUES($1,$2,$3,$4,$5) RETURNING *',params);
        }
      }else if(section==='cash'){
        if(body.remove===true)result=await db.query('UPDATE studio_cash SET voided=true WHERE id=$1 AND NOT voided RETURNING id',[id]);
        else{
          if(!money(Math.abs(body.amount))||!Number.isInteger(body.amount)||!body.amount||!/^\d{4}-\d{2}-\d{2}$/.test(body.day))throw invalid('Kiểm tra số tiền và ngày.');
          const params=[text(body.title,100,true),body.day,text(body.method,50,true),body.amount];
          result=id?await db.query('UPDATE studio_cash SET title=$1,day=$2,method=$3,amount=$4 WHERE id=$5 AND NOT voided RETURNING *',[...params,id]):
            await db.query('INSERT INTO studio_cash(title,day,method,amount) VALUES($1,$2,$3,$4) RETURNING *',params);
        }
      }else if (section === "reviews") {
        if(!/^[1-9][0-9]{0,17}$/.test(String(id)) || typeof body.visible!=="boolean") throw invalid("Đánh giá không hợp lệ.");
        result=await db.query(body.grouped===true?
          "UPDATE order_review_groups SET visible=$3,reply=$4 WHERE order_id=$1 AND group_key=$2 AND rating IS NOT NULL RETURNING order_id AS id,group_key AS product_id,visible,reply":
          "UPDATE product_reviews SET visible=$3,reply=$4 WHERE order_id=$1 AND product_id=$2 RETURNING order_id AS id,product_id,visible,reply",
          [id,key(body.productId),body.visible,text(body.reply,500)||null]);
      } else if (section === "costs") {
        if(!money(body.amount)) throw invalid("Giá vốn không hợp lệ.");
        const order = text(id,80,true);
        const target = /^[0-9a-f-]{36}$/.test(order) ? "custom_orders SET cost_amount=$2 WHERE request_id::text" : "cod_orders SET cost_amount=$2 WHERE code";
        result = await db.query("UPDATE "+target+"=$1 AND status='completed' RETURNING $1::text AS id,cost_amount",[order,body.amount]);
      } else if (section === "expenses") {
        if (id && !/^[1-9][0-9]{0,17}$/.test(String(id))) throw invalid("Mã khoản chi không hợp lệ.");
        if (body.voided === true) {
          result = await db.query("UPDATE studio_expenses SET voided=true WHERE id=$1 AND NOT voided RETURNING id",[id]);
        } else {
          if (!money(body.amount) || !body.amount || !/^\d{4}-\d{2}-\d{2}$/.test(body.day)
              || !Number.isFinite(Date.parse(body.day)) || new Date(body.day).toISOString().slice(0,10)!==body.day
              || typeof body.paid!=="boolean") throw invalid("Kiểm tra lại ngày và số tiền.");
          const values=[text(body.title,120,true),text(body.category,60,true),body.amount,body.day,body.paid];
          result = id ? await db.query("UPDATE studio_expenses SET title=$1,category=$2,amount=$3,spent_on=$4,paid=$5 WHERE id=$6 AND NOT voided RETURNING *",[...values,id])
            : await db.query("INSERT INTO studio_expenses(title,category,amount,spent_on,paid) VALUES($1,$2,$3,$4,$5) RETURNING *",values);
        }
      } else if (section === "categories") {
        result = await db.query("INSERT INTO categories(id,name) VALUES($1,$2) ON CONFLICT(id) DO UPDATE SET name=excluded.name RETURNING *",
          [key(id),text(body.name,100,true)]);
      } else if (section === "products") {
        if(body.initialPrice!=null){
          await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[String(id)]);
          if((await db.query('SELECT id FROM products WHERE id=$1',[id])).rowCount)throw invalid('Mã sản phẩm đã tồn tại.');
        }
        let image = text(body.image,200,true);
        if(body.imageData){
          const bytes=Buffer.from(String(body.imageData),'base64');
          if(bytes.length>70000||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw invalid('Ảnh không hợp lệ.');
          const ref=require('node:crypto').randomBytes(16).toString('hex');
          await db.query('INSERT INTO studio_images VALUES($1,$2)',[ref,bytes]);
          image='images/studio/'+ref+'.webp';
        }
        if (!/^[A-Z]{2}-[0-9]{3}$/.test(id ?? "") || !/^images\/[A-Za-z0-9_/-]+\.(webp|png|jpe?g|avif)$/i.test(image)
          || !Number.isInteger(body.displayOrder) || body.displayOrder < 1 || body.displayOrder > 10000) throw invalid("Kiểm tra mã, ảnh và thứ tự của sản phẩm.");
        result = await db.query(
          "INSERT INTO products(id,category_id,name,description,image,material,is_active,display_order,custom_enabled) "
          + "VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(id) DO UPDATE SET category_id=excluded.category_id,name=excluded.name,"
          + "description=excluded.description,image=excluded.image,material=excluded.material,is_active=excluded.is_active,"
          + "display_order=excluded.display_order,custom_enabled=excluded.custom_enabled "
          + "WHERE products.deleted_at IS NULL RETURNING *",
          [id,key(body.categoryId),text(body.name,100,true),text(body.description,1500),image,
            text(body.material,200),active,body.displayOrder,body.customEnabled === true]);
        if(body.initialPrice!=null && result.rowCount){
          if(!money(body.initialPrice)||!Number.isInteger(body.initialStock)||body.initialStock<0||body.initialStock>100000)throw invalid('Kiểm tra giá và tồn kho.');
          await db.query("INSERT INTO product_variants(id,product_id,name,price,stock_quantity) VALUES($1,$2,'Mặc định',$3,$4)",[id+'-DEFAULT',id,body.initialPrice,body.initialStock]);
        }
      } else if (section === "variants") {
        if (!money(body.price) || !Number.isInteger(body.stock) || body.stock < 0 || body.stock > 100000) {
          throw invalid("Giá và tồn phải là số nguyên không âm.");
        }
        await checkReservedStock(db, { variantId: key(id), stock: body.stock });
        result = await db.query(
          "INSERT INTO product_variants(id,product_id,name,color,size,price,stock_quantity,is_active) "
          + "SELECT $1,p.id,$3,$4,$5,$6,$7,$8 FROM products p WHERE p.id=$2 AND p.deleted_at IS NULL "
          + "ON CONFLICT(id) DO UPDATE SET name=excluded.name,color=excluded.color,size=excluded.size,price=excluded.price,"
          + "stock_quantity=excluded.stock_quantity,is_active=excluded.is_active WHERE product_variants.product_id=excluded.product_id AND ($9::integer IS NULL OR product_variants.stock_quantity=$9) RETURNING *",
          [key(id),key(body.productId),text(body.name,100,true),text(body.color,120),text(body.size,120),body.price,body.stock,active,body.expectedStock??null]);
      } else if(section==='gifts'&&body.remove===true){
        if(key(id)===customGiftSetId)throw invalid('Không thể xóa bộ quà tự chọn.');
        await db.query('SELECT id FROM gift_sets WHERE id=$1 FOR UPDATE',[id]);
        await db.query('DELETE FROM gift_set_variants WHERE gift_set_id=$1',[id]);
        result=await db.query('DELETE FROM gift_sets WHERE id=$1 RETURNING id',[id]);
      } else if (section === "gifts") {
        key(id);
        if (id === customGiftSetId) throw invalid("Mã này dành cho bộ quà tự chọn.");
        const items = body.items;
        if (!Array.isArray(items) || items.length > 30 || !items.some(i=>i?.quantity > 0)
          || new Set(items.map(i=>i?.variantId)).size !== items.length) throw invalid("Bộ mẫu cần có ít nhất một món và không trùng mã biến thể.");
        result = await db.query(
          "INSERT INTO gift_sets(id,name,is_active) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET name=excluded.name,is_active=excluded.is_active RETURNING *",
          [id,text(body.name,100,true),active]);
        await db.query("DELETE FROM gift_set_variants WHERE gift_set_id=$1",[id]);
        for (const item of items) {
          if (!Number.isInteger(item?.quantity) || item.quantity < 0 || item.quantity > 99) throw invalid("Số món trong mẫu không hợp lệ.");
          const saved = await db.query("INSERT INTO gift_set_variants(gift_set_id,variant_id,default_quantity) "
            + "SELECT $1,v.id,$3 FROM product_variants v JOIN products p ON p.id=v.product_id WHERE v.id=$2 AND (NOT $4 OR v.is_active AND p.is_active)",
          [id,key(item.variantId),item.quantity,active]);
          if (!saved.rowCount) throw invalid("Mẫu có biến thể không tồn tại hoặc đã dừng bán.");
        }
      } else if (section === "users") {
        if (!/^[1-9][0-9]{0,17}$/.test(String(id)) || !["admin","customer"].includes(body.role)) throw invalid("Quyền người dùng không hợp lệ.");
        if (actor === "account:" + id && (body.role !== "admin" || !active)) throw invalid("Dùng tài khoản quản trị khác để thay quyền của chính mình.");
        const staff = body.staffRole || null;
        if (staff && (body.role !== "customer" || !["sales","stock","manager"].includes(staff))) throw invalid("Vai trò nhân viên không hợp lệ.");
        result = await db.query("UPDATE shop_accounts SET role=$2,active=$3,staff_role=$4 WHERE id=$1 RETURNING id,email,display_name,role,active,staff_role",
          [id,body.role,active,staff]);
        if (!active) await db.query("DELETE FROM shop_sessions WHERE account_id=$1",[id]);
      } else if (section === "vouchers") {
        const code = voucherCode(body.code);
        const starts = when(body.startsAt);
        const end = when(body.endsAt,true);
        if (!code || !["fixed","percent"].includes(body.kind) || !money(body.amount) || !body.amount
          || (body.kind === "percent" && body.amount > 100) || !money(body.minimum ?? 0)
          || (body.maxDiscount != null && (!money(body.maxDiscount) || !body.maxDiscount))
          || !Number.isInteger(body.maxUses) || body.maxUses <= 0 || end <= (starts ?? new Date())) throw invalid("Kiểm tra loại, thời hạn, phạm vi và hạn mức voucher.");
        // Điền cả hai thì voucher chỉ áp dụng cho sản phẩm đó, nên sản phẩm phải thuộc danh mục đã chọn.
        if (body.categoryId && body.productId) {
          const match = await db.query("SELECT 1 FROM products WHERE id=$1 AND category_id=$2",
            [key(body.productId), key(body.categoryId)]);
          if (!match.rows.length) throw invalid("Sản phẩm không thuộc danh mục đã chọn.");
        }
        result = await db.query(
          "INSERT INTO shop_vouchers(code,kind,amount,minimum,max_discount,max_uses,category_id,product_id,return_on_customer_cancel,starts_at,ends_at,enabled) "
          + "VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,coalesce($10,now()),$11,$12) ON CONFLICT(code) DO UPDATE SET "
          + "kind=excluded.kind,amount=excluded.amount,minimum=excluded.minimum,max_discount=excluded.max_discount,max_uses=excluded.max_uses,"
          + "category_id=excluded.category_id,product_id=excluded.product_id,return_on_customer_cancel=excluded.return_on_customer_cancel,"
          + "starts_at=excluded.starts_at,ends_at=excluded.ends_at,enabled=excluded.enabled RETURNING *",
          [code,body.kind,body.amount,body.minimum ?? 0,body.maxDiscount ?? null,body.maxUses,
            body.categoryId ? key(body.categoryId) : null,body.productId ? key(body.productId) : null,body.returnOnCustomerCancel === true,
            starts,end,active]);
      } else if (section === "promotions") {
        const starts = when(body.startsAt);
        const end = when(body.endsAt);
        if (!Number.isInteger(body.percent) || body.percent < 1 || body.percent > 50 || (end && end <= (starts ?? new Date()))
          || (id != null && !/^[1-9][0-9]{0,17}$/.test(String(id)))) throw invalid("Khuyến mãi sản phẩm từ 1% đến 50% và cần có thời hạn hợp lệ.");
        const args=[key(body.productId),body.percent,body.combinable !== false,active,starts,end];
        result = id == null
          ? await db.query("INSERT INTO shop_promotions(product_id,percent,combinable,enabled,starts_at,ends_at) "
            + "VALUES($1,$2,$3,$4,coalesce($5,now()),$6) RETURNING *", args)
          : await db.query("UPDATE shop_promotions SET product_id=$1,percent=$2,combinable=$3,enabled=$4,starts_at=coalesce($5,now()),ends_at=$6 WHERE id=$7 RETURNING *", [...args,id]);
      } else if(section==='areaRates'){
        if(!/^province-[0-9]{2}$/.test(id))throw invalid('Tỉnh thành không hợp lệ.');
        if(body.remove)result=await db.query('DELETE FROM studio_area_rates WHERE area_id=$1 RETURNING area_id AS id',[id]);
        else{
          if(!money(body.fee))throw invalid('Phí vận chuyển không hợp lệ.');
          result=await db.query('INSERT INTO studio_area_rates(area_id,fee) VALUES($1,$2) ON CONFLICT(area_id) DO UPDATE SET fee=excluded.fee RETURNING area_id AS id',[id,body.fee]);
        }
      } else if (section === "shipping") {
        const { hcm, other } = body ?? {};
        if (!money(hcm) || !money(other)) throw invalid("Nhập phí giao hợp lệ cho cả hai khu vực.");
        await db.query(
          "INSERT INTO shop_shipping_rates(region,fee) VALUES('hcm',$1),('other',$2) "
          + "ON CONFLICT(region) DO UPDATE SET fee=excluded.fee", [hcm,other]);
        await db.query("INSERT INTO shop_admin_events(actor,subject,event) VALUES($1,'shipping:rates','saved')",[actor]);
        return { hcm, other };
      } else if (section === "refunds") {
        const row = await settleRefund(db,id,body.action,body.reference,actor);
        result = { rows:[row] };
      } else throw new OrderError(404,"ADMIN_SECTION_NOT_FOUND","Không tìm thấy khu vực quản lý.");
      if (!result.rows?.length) throw new OrderError(409,"ADMIN_UPDATE_CONFLICT","Bản ghi không tồn tại hoặc không thể thay đổi.");
      const row = result.rows[0];
      await db.query("INSERT INTO shop_admin_events(actor,subject,event) VALUES($1,$2,$3)",
        [actor,section + ":" + (row.id ?? row.code ?? ""), "saved"]);
      return row;
    }).catch(error => {
      if (["23503","23514","23505","22P02"].includes(error.code)) throw invalid("Dữ liệu tham chiếu sai hoặc đã tồn tại.");
      throw error;
    });
  }
  async function removeCategory(body, actor) {
    const id = key(body?.id);
    try {
      return await transaction(pool, async db => {
        const { rows: [category] } = await db.query(
          "DELETE FROM categories WHERE id=$1 RETURNING id, name", [id]);
        if (!category) throw new OrderError(404, "CATEGORY_NOT_FOUND", "Danh mục đã bị xóa hoặc không tồn tại.");
        await db.query("INSERT INTO shop_admin_events(actor,subject,event) VALUES($1,$2,$3)",
          [actor, "categories:" + id, "removed"]);
        return category;
      });
    } catch (error) {
      if (["23001", "23503"].includes(error.code)) {
        throw new OrderError(409, "CATEGORY_IN_USE", "Danh mục đang được sản phẩm hoặc voucher sử dụng. Hãy chuyển các liên kết trước khi xóa.");
      }
      throw error;
    }
  }

  async function removeProduct(body, actor) {
    const id = key(body?.id);
    return transaction(pool, async db => {
      // Dùng cùng thứ tự khóa biến thể với checkout và xử lý giao hàng.
      const variants = await db.query("SELECT id FROM product_variants WHERE product_id=$1 ORDER BY id FOR UPDATE", [id]);
      const { rows: [product] } = await db.query(
        "SELECT id,name FROM products WHERE id=$1 AND deleted_at IS NULL FOR UPDATE", [id]);
      if (!product) throw new OrderError(404, "PRODUCT_NOT_FOUND", "Sản phẩm đã bị xóa hoặc không tồn tại.");

      const { rows: [{ used }] } = await db.query(
        "SELECT EXISTS (SELECT 1 FROM custom_requests WHERE details #>> '{variant,id}' = ANY($1::text[])) AS used",
        [variants.rows.map(variant => variant.id)]);
      let softDeleted = used;
      if (!softDeleted) {
        await db.query("SAVEPOINT remove_product");
        try {
          await db.query("DELETE FROM product_variants WHERE product_id=$1", [id]);
          await db.query("DELETE FROM products WHERE id=$1", [id]);
        } catch (error) {
          if (!["23001", "23503"].includes(error.code)) throw error;
          await db.query("ROLLBACK TO SAVEPOINT remove_product");
          softDeleted = true;
        }
        await db.query("RELEASE SAVEPOINT remove_product");
      }
      if (softDeleted) {
        await db.query("UPDATE products SET is_active=false,deleted_at=now() WHERE id=$1", [id]);
      }
      await db.query("INSERT INTO shop_admin_events(actor,subject,event) VALUES($1,$2,$3)",
        [actor, "products:" + id, softDeleted ? "archived" : "removed"]);
      return { ...product, softDeleted };
    });
  }

  async function removePromotion(body, actor) {
    const id = String(body?.id ?? "");
    if (!/^[1-9][0-9]{0,17}$/.test(id)) throw invalid("Mã khuyến mãi không hợp lệ.");
    return transaction(pool, async db => {
      const { rows: [promotion] } = await db.query(
        "DELETE FROM shop_promotions WHERE id=$1 RETURNING id", [id]);
      if (!promotion) throw new OrderError(404, "PROMOTION_NOT_FOUND", "Khuyến mãi đã bị xóa hoặc không tồn tại.");
      await db.query("INSERT INTO shop_admin_events(actor,subject,event) VALUES($1,$2,$3)",
        [actor, "promotions:" + id, "removed"]);
      return promotion;
    });
  }

  return { list,save,removeCategory,removeProduct,removePromotion };
}

module.exports = { createAdmin };
