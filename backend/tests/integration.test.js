const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const fs = require('node:fs');
const { Client, Pool } = require('pg');
const { run, status, migrations, required, demo } = require('../../database/migrate');
require('../src/config/local')();
require('dotenv').config({path:path.resolve(__dirname,'../.env'),quiet:true});

// Chỉ tạo và dọn database có tên ngẫu nhiên của chính lần chạy này.
const name = 'lenly_test_' + randomUUID().replaceAll('-','');
let admin, created, pool, server, origin;
before(async () => {
  if (process.env.DATABASE_URL || !['127.0.0.1','localhost','::1'].includes(process.env.PGHOST)) {
    throw Error('Chỉ chạy test PostgreSQL local qua PGHOST.');
  }
  process.env.M3_ADMIN_PASSWORD = randomUUID();
  process.env.M4_PAYMENT_MODE = 'demo';
  admin = new Client({database:'postgres'});
  await admin.connect();
  await admin.query('CREATE DATABASE ' + name);
  created = true;
  pool = new Pool({database:name});
  for (const mode of ['migrate','required','demo']) await run(pool,mode);
  server = require('../src/app').createApp(pool,{preview:true}).listen(0,'127.0.0.1');
  await once(server,'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
  if (pool) await pool.end();
  try { if (created) await admin.query('DROP DATABASE ' + name); }
  finally { if (admin) await admin.end(); }
});

function session() {
  const cookies = new Map();
  return async (route, body, expected = 200, raw = false) => {
    const cookie = [...cookies.values()].join('; ');
    const res = await fetch(origin + '/api/order-flow' + route, {
      method:body ? 'POST' : 'GET', headers:{'Content-Type':'application/json',cookie},
      body:body && JSON.stringify(body)
    });
    if (raw) {
      assert.equal(res.status,expected,route);
      return res;
    }
    const data = await res.json();
    assert.equal(res.status,expected,route + ' ' + JSON.stringify(data.error));
    for (const header of res.headers.getSetCookie()) {
      const pair = header.split(';')[0];
      cookies.set(pair.split('=')[0],pair);
    }
    return data.data;
  };
}

test('Chạy lại migration và seed không đổi giá, số khuyến mãi, sản phẩm và lịch sử', async () => {
  const summary = async () => (await pool.query(`SELECT
    (SELECT count(*)::int FROM products) AS products,
    (SELECT count(*)::int FROM shop_promotions) AS promos,
    (SELECT price FROM product_variants WHERE id='TL-001-DEFAULT') AS price,
    (SELECT count(*)::int FROM gift_sets) AS gifts`)).rows[0];
  const first = await summary();
  assert.deepEqual(first,{products:42,promos:4,price:175000,gifts:0});
  for (const mode of ['migrate','required','demo']) await run(pool,mode);
  assert.deepEqual(await summary(),first);
  assert.equal((await status(pool)).size,migrations.length+required.length+demo.length);
});

test('Trang, tài nguyên, chuyển hướng và bảo vệ checkout', async () => {
  const files = fs.readdirSync(path.resolve(__dirname,'../../frontend/pages'));
  const urls = new Set();
  for (const f of ['index.html', ...files]) {
    const url = origin + '/' + f;
    const r = await fetch(url,{redirect:'manual'});
    if (f === 'checkout.html') {
      assert.equal(r.status,302);
      assert.match(r.headers.get('location'),/account/);
      continue;
    }
    assert.equal(r.status,200,url);
    for (const [,src] of (await r.text()).matchAll(/(?:href|src)=["']([^"']+\.(?:js|css|svg|png|webp))["']/g)) {
      const asset = new URL(src,url);
      if (asset.origin === origin) urls.add(asset.href);
    }
  }
  for (const url of urls) assert.equal((await fetch(url)).status,200,url);
  assert.equal((await fetch(origin+'/pages/checkout.html')).url.includes('account'),true);
});

test('Danh mục, tồn kho, ảnh và mã không hợp lệ', async () => {
  const url = origin+'/api/products';
  const {data} = await (await fetch(url)).json();
  assert.equal(data.length,42);
  assert.equal(data.filter(p=>/^(VT|GQ)-/.test(p.id)).length,27);
  const { purchaseProductImage } = await import('../../frontend/js/services/purchase-catalog.js');
  for (const p of data) {
    assert.equal((await fetch(url+'/'+p.id)).status,200,p.id);
    assert.ok(p.variants.length);
    const img = purchaseProductImage(p);
    assert.equal((await fetch(origin+'/'+img)).status,200,img);
  }
  assert.equal((await fetch(url+'/KC-001')).status,200);
  assert.equal((await fetch(url+'/bad')).status,400);
  assert.equal((await fetch(url+'/ZZ-999')).status,404);
});

test('Quản trị thêm, sửa, xóa danh mục và kiểm tra quyền', async () => {
  const api = session();
  const route = '/admin/manage/categories';
  const body = {id:'tap-demo',name:'Danh mục thử'};
  await api(route,body,401);
  await api('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  await api(route,body);
  await api(route,{...body,name:'Đã sửa'});
  assert.equal((await pool.query('SELECT name FROM categories WHERE id=$1',[body.id])).rows[0].name,'Đã sửa');
  await api(route+'/remove',{id:body.id});
  assert.equal((await pool.query('SELECT id FROM categories WHERE id=$1',[body.id])).rowCount,0);
});

test('VNPay Sandbox: tạo liên kết, kiểm tra IPN và ghi nhận một lần trên đơn thử', async t => {
  const { createHmac } = require('node:crypto');
  const settings = {
    M4_PAYMENT_MODE: 'vnpay', M4_PUBLIC_ORIGIN: 'https://lenly.example.invalid',
    M4_VNPAY_TMN_CODE: 'TEST0001', M4_VNPAY_HASH_SECRET: randomUUID()
  };
  for (const [key, value] of Object.entries(settings)) {
    const before = process.env[key];
    process.env[key] = value;
    t.after(() => {
      if (before === undefined) delete process.env[key];
      else process.env[key] = before;
    });
  }
  const customer = session(), staff = session();
  assert.deepEqual(await customer('/payments/config'), { enabled:true, provider:'vnpay' });
  await customer('/account/register',{name:'Khách thử',email:'sandbox@example.invalid',password:randomUUID()},201);
  await staff('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const body = { items:[{variantId:'KC-002-DEFAULT',quantity:1}], areaId:'province-79',
    recipient:'Khách thử', phone:'0900000000', address:'Địa chỉ mẫu', paymentMethod:'sandbox' };
  const quote = await customer('/cod/quote',body);
  const order = await customer('/cod/orders',{...body,quoteVersion:quote.quoteVersion,requestKey:randomUUID()},201);
  const payment = await customer('/payments/start',{kind:'ready',code:order.code});
  const link = new URL(payment.url);
  assert.equal(link.origin,'https://sandbox.vnpaytest.vn');
  assert.equal(link.searchParams.get('vnp_ReturnUrl'), settings.M4_PUBLIC_ORIGIN + '/payment.html');
  assert.equal(link.searchParams.get('vnp_Amount'),String(order.total * 100));
  // Callback giả lập dùng khóa tạm. Không gửi yêu cầu ra ngoài máy.
  const params = new URLSearchParams({
    vnp_Amount:String(order.total * 100),vnp_ResponseCode:'00',vnp_TmnCode:settings.M4_VNPAY_TMN_CODE,
    vnp_TransactionNo:'100001',vnp_TransactionStatus:'00',vnp_TxnRef:link.searchParams.get('vnp_TxnRef')
  });
  async function notify(hash) {
    const response = await fetch(origin+'/api/order-flow/payments/vnpay/ipn?'+params+'&vnp_SecureHash='+hash);
    return (await response.json()).RspCode;
  }
  assert.equal(await notify('0'.repeat(128)),'97');
  assert.notEqual((await staff('/admin/orders/'+order.code)).paymentStatus,'paid');
  const signature = createHmac('sha512',settings.M4_VNPAY_HASH_SECRET).update(params.toString()).digest('hex');
  assert.equal(await notify(signature),'00');
  assert.equal(await notify(signature),'02');
  assert.equal((await staff('/admin/orders/'+order.code)).paymentStatus,'paid');
  assert.equal((await customer('/payments/result?id='+payment.id)).status,'paid');
});

test('Đăng ký, đăng nhập, giỏ hàng, COD, giao hàng và thanh toán mô phỏng', async () => {
  const customer = session(), staff = session();
  const user = {name:'Khách mẫu',email:'test@example.invalid',password:randomUUID()};
  await customer('/account/register',user,201);
  await customer('/account/logout',{});
  await customer('/account/login',user);
  await staff('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  assert.deepEqual(await customer('/payments/config'), {enabled:true, provider:'demo'});
  const item = {variantId:'KC-001-DEFAULT',quantity:1};
  const cart = {items:[item],areaId:'province-79',recipient:user.name,phone:'0900000000',address:'Địa chỉ mẫu'};
  await customer('/cod/quote',{...cart,items:[{...item,quantity:99}]},409);
  for (const paymentMethod of ['cod','sandbox']) {
    const body = {...cart,paymentMethod};
    const quote = await customer('/cod/quote',body);
    const order = await customer('/cod/orders',{...body,quoteVersion:quote.quoteVersion,requestKey:randomUUID()},201);
    assert.equal(order.total,quote.total);
    if (paymentMethod === 'cod') {
      const route = '/admin/orders/'+order.code;
      const address={recipient:'Người nhận mới',phone:'0900000001',address:'Địa chỉ đã sửa'};
      await staff(route+'/recipient',address);
      const edited=await staff(route);
      assert.equal(edited.recipient,address.recipient);
      assert.equal(edited.status,'pending');
      assert.equal(edited.total,quote.total);
      await staff(route+'/confirm',{});
      for (const action of ['preparing','shipping','completed']) {
        await staff(route+'/status',{action,collected:true});
      }
      assert.equal((await staff(route)).status,'completed');
      await staff(route+'/recipient',address,409);
      const history = await customer('/account/orders');
      const completed = history.find(o=>o.code===order.code);
      assert.equal(completed.status,'completed');
      const [buyer] = (await staff('/admin/manage/users?q=test%40example.invalid')).filter(r=>r.email===user.email);
      assert.equal(buyer.purchases,1);
      const {rows:[stored]} = await pool.query("SELECT estimated_cost,paid_amount, (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date::text AS day FROM cod_orders WHERE code=$1",[order.code]);
      assert.equal(Number(buyer.spent),stored.paid_amount);
      assert.ok(stored.estimated_cost>0);
      const path='/admin/manage/dashboard?from='+stored.day+'&to='+stored.day;
      const before=(await staff(path)).daily[0];
      assert.ok(before.missing>0);
      assert.ok(Number((await staff(path)).buyers)>0);
      await staff('/admin/manage/costs',{id:order.code,amount:12000});
      const expense=await staff('/admin/manage/expenses',{day:stored.day,title:'Gói hàng',category:'Vật tư',paid:true,amount:5000});
      const after=(await staff(path)).daily[0];
      assert.equal(after.missing,before.missing-1);
      assert.equal(after.cost,before.cost+12000);
      assert.equal(after.expense,before.expense+5000);
      assert.equal(after.revenue,before.revenue);
      const [product]=(await staff('/admin/manage/products?from='+stored.day+'&to='+stored.day)).filter(r=>r.id==='KC-001');
      const {rows:[qty]}=await pool.query("SELECT sum(i.quantity)::int sold FROM cod_order_items i JOIN cod_orders o ON i.order_id=o.id JOIN product_variants v ON v.id=i.variant_id WHERE o.status='completed' AND v.product_id='KC-001' AND (o.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date=$1",[stored.day]);
      assert.equal(product.sold,qty.sold);
      assert.ok((await staff('/admin/manage/cash')).some(x=>x.id===order.code && x.amount===stored.paid_amount));
      await staff('/admin/manage/expenses',{id:expense.id,voided:true});
      assert.equal((await staff(path)).daily[0].expense,before.expense);
      const review = {rating:5, comment:'Đánh giá thử',orderCode:order.code};
      await customer('/products/KC-001/reviews',review,201);
      await customer('/products/KC-001/reviews',review,409);
      const entry=(await staff('/admin/manage/reviews')).find(r=>r.code===order.code);
      const reply={id:entry.order_id,productId:'KC-001',reply:'Cảm ơn bạn!',visible:false};
      await staff('/admin/manage/reviews',reply);
      assert.ok(!(await customer('/products/KC-001/reviews')).reviews.some(r=>r.comment===review.comment));
      await staff('/admin/manage/reviews',{...reply,visible:true});
      assert.ok((await customer('/products/KC-001/reviews')).reviews.some(r=>r.reply===reply.reply));
    } else {
      const payment = await customer('/payments/start',{kind:'ready',code:order.code});
      assert.equal(payment.provider,'demo');
      const ticket = new URL(payment.url,origin).searchParams.get('ticket');
      await customer('/payments/demo',{id:payment.id,ticket,outcome:'paid'});
      assert.equal((await staff('/admin/orders/'+order.code)).paymentStatus,'paid');
    }
  }
});

test('Liên kết cũ giữ tham số và không công khai file cấu hình', async () => {
  for (const page of ['admin','register','account','payment','custom']) {
    const res = await fetch(origin + '/pages/' + page + '-m4.html?id=123');
    assert.equal(res.url,origin + '/' + page + '.html?id=123');
    assert.equal(res.status,200);
  }
  for (const url of ['/backend/.env','/.env','/database/migrate.js']) {
    assert.equal((await fetch(origin+url)).status,404);
  }
});

test('SQL cũ phải có xác nhận, lỗi hoàn tác và giữ nguyên sản phẩm', async () => {
  const oldName = name + '_legacy';
  await admin.query('CREATE DATABASE ' + oldName);
  const old = new Pool({database:oldName});
  try {
    const dir = path.resolve(__dirname, '../..');
    const scripts = require('./fixtures/legacy/scripts.json');
    assert.equal(scripts.length, 20);
    // Giữ nguyên dữ liệu kiểm thử cũ kể cả khi dùng chung SQL với bản hiện tại.
    const sql = scripts.map(file => fs.readFileSync(path.join(dir, file), 'utf8').replaceAll('\r\n', '\n'));
    const digest = createHash('sha256').update(JSON.stringify(sql)).digest('hex');
    assert.equal(digest, '8524ba6df59b15a046cb71fab002b83964e34549d2d2ececb222f955b53eeb1e', 'Bộ SQL cũ đã thay đổi. Kiểm tra các file dùng chung.');
    for (const statement of sql) await old.query(statement);
    const products = async () => (await old.query('SELECT * FROM products ORDER BY id')).rows;
    const initial = await products();
    assert.ok(initial.length);
    await assert.rejects(run(old,'migrate'),/adopt/);
    assert.equal((await status(old)).size,0);
    await run(old,'migrate',['--adopt']);
    await run(old,'required');
    await assert.rejects(run(old,'demo'),/include-existing/);
    assert.deepEqual(await products(),initial);
  } finally {
    await old.end();
    await admin.query('DROP DATABASE ' + oldName);
  }
});

test('Sản phẩm mới và biến thể xuất hiện trên API rồi được gỡ', async () => {
  const staff = session();
  await staff('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const item = {id:'ZZ-123',name:'Móc thử',categoryId:'moc-khoa',image:'images/product-1.webp',displayOrder:211};
  const url = origin + '/api/products/' + item.id;
  await staff('/admin/manage/products',item);
  await staff('/admin/manage/variants',{id:'ZZ-123-DEFAULT',productId:item.id,name:'Mẫu',price:15000,stock:3});
  await staff('/admin/manage/products',{...item,name:'Đã đổi tên'});
  const {data} = await (await fetch(url)).json();
  assert.equal(data.name,'Đã đổi tên');
  assert.equal(data.variants[0].stockQuantity,3);
  await staff('/admin/manage/products/remove',{id:item.id});
  assert.equal((await fetch(url)).status,404);
});

test('Đơn quà lưu 7 món và 3 phụ kiện đúng số lượng', async () => {
  const customer = session();
  await customer('/account/register',{name:'Thử bộ quà',email:'gift@example.invalid',password:randomUUID()},201);
  const items = ['KC-001','GQ-001','GQ-003','GQ-005'].map((id,i)=>({variantId:id+'-DEFAULT',quantity:i?1:7}));
  const body = {items:[], gifts:[{giftSetId:'GIFT-TU-CHON',setQuantity:1,items}],
    areaId:'province-79',recipient:'Khách mẫu',phone:'0900000000',address:'Địa chỉ mẫu',paymentMethod:'cod'};
  const quote = await customer('/cod/quote',body);
  const order = await customer('/cod/orders',{...body,quoteVersion:quote.quoteVersion,requestKey:randomUUID()},201);
  assert.equal(order.total,quote.total);
  const rows = await pool.query('SELECT i.variant_id, i.quantity FROM cod_order_items i JOIN cod_orders o ON i.order_id=o.id WHERE o.code=$1',[order.code]);
  assert.deepEqual(Object.fromEntries(rows.rows.map(r=>[r.variant_id,r.quantity])),
    Object.fromEntries(items.map(i=>[i.variantId,i.quantity])));
});

test('Báo giá không làm mới admin, tạo đơn giữ voucher và hủy trả lượt theo cấu hình',async()=>{
  const a=session(),admin=session();
  await a('/account/register',{name:'Thử voucher',email:'voucher@example.invalid',password:randomUUID()},201);
  await admin('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  for(const release of [true,false]){
    const code=release?'QARETURN':'QAKEEP';
    await pool.query("INSERT INTO shop_vouchers(code,kind,amount,max_uses,ends_at,return_on_customer_cancel) VALUES($1,'fixed',1000,1,now()+interval '1 day',$2)",[code,release]);
    const body={items:[{variantId:'KC-002-DEFAULT',quantity:1}],areaId:'province-79',recipient:'Khách thử',
      phone:'0900000000',address:'Địa chỉ mẫu',paymentMethod:'cod',voucherCode:code};
    const before=await admin('/admin/revision');
    const q=await a('/cod/quote',body);
    assert.equal(q.voucherDiscount,1000);
    assert.equal(await admin('/admin/revision'),before);
    const order=await a('/cod/orders',{...body,quoteVersion:q.quoteVersion,requestKey:randomUUID()},201);
    assert.notEqual(await admin('/admin/revision'),before);
    await a('/cod/quote',body,422);
    await a('/account/orders/'+order.code+'/cancel',{reason:'Đổi ý'});
    await a('/cod/quote',body,release?200:422);
    const v=(await admin('/admin/manage/vouchers')).find(row=>row.code===code);
    assert.equal(v.used,release?0:1);
  }
});

test('Giữ kho, hủy, giao thất bại, hoàn kho và hoàn tiền một lần',async()=>{
  const a=session(),s=session();
  const user=await a('/account/register',{name:'Khách thử',email:'audit@example.invalid',password:randomUUID()},201);
  await s('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const item={id:'ZZ-111',name:'Móc thử',categoryId:'moc-khoa',image:'images/product-1.webp',displayOrder:212};
  await s('/admin/manage/products',item);
  const variant={id:'ZZ-111-DEFAULT',productId:item.id,name:'Mẫu',price:15000,stock:8};
  await s('/admin/manage/variants',variant);
  const stock=async()=> (await (await fetch(origin+'/api/products/ZZ-111')).json()).data.variants[0].stockQuantity;
  const body={items:[{variantId:variant.id,quantity:4}],areaId:'province-79',recipient:'Khách thử',
    phone:'0900000000',address:'Địa chỉ mẫu',paymentMethod:'cod',checkoutAccountId:user.id};
  await a('/cod/quote',{...body,checkoutAccountId:'wrong'},409);
  async function place(paymentMethod){
    const input={...body,paymentMethod};
    const q=await a('/cod/quote',input);
    return a('/cod/orders',{...input,quoteVersion:q.quoteVersion,requestKey:randomUUID()},201);
  }
  async function compareStock(physical,reserved) {
    const v=(await s('/admin/manage/variants')).find(row=>row.id===variant.id);
    const p=(await s('/admin/manage/products')).find(row=>row.id===item.id);
    assert.deepEqual([v.stock_quantity,v.reserved,v.available,p.available,await stock()],
        [physical,reserved,physical-reserved,physical-reserved,physical-reserved]);
    assert.equal(p.sold,0);
  }
  const one=await place('cod'),two=await place('cod');
  await compareStock(8,8);
  await s('/admin/manage/variants',{...variant,stock:9,expectedStock:10},409);
  assert.equal(await stock(),0);
  await s('/admin/manage/variants',{...variant,stock:4},409);
  await a('/account/orders/'+one.code+'/cancel',{reason:'Đổi ý'});
  assert.equal(await stock(),4);
  await compareStock(8,4);
  const route='/admin/orders/'+two.code;
  await s(route+'/confirm',{});
  for(const action of ['preparing','shipping','delivery_failed','cancelled','return_stock']){
    await s(route+'/status',{action,reason:'Khách hủy',checked:true});
  }
  await s(route+'/status',{action:'return_stock',checked:true},409);
  assert.equal(await stock(),8);
  await compareStock(8,0);
  const paid=await place('sandbox');
  const payment=await a('/payments/start',{kind:'ready',code:paid.code});
  const ticket=new URL(payment.url,origin).searchParams.get('ticket');
  await a('/payments/demo',{id:payment.id,ticket,outcome:'paid'});
  await a('/account/orders/'+paid.code+'/cancel',{reason:'Đổi ý'});
  const {rows}=await pool.query('SELECT r.id,r.amount FROM shop_refunds r JOIN cod_orders o ON o.id=r.cod_order_id WHERE o.code=$1',[paid.code]);
  assert.equal(rows.length,1);
  assert.equal(rows[0].amount,paid.total);
  const refund={id:String(rows[0].id),reference:'DEMO-111',action:'refunded'};
  await s('/admin/manage/refunds',{...refund,action:'refunding'});
  await s('/admin/manage/refunds',refund);
  await s('/admin/manage/refunds',refund,409);
  assert.equal((await s('/admin/orders/'+paid.code)).paymentStatus,'refunded');
  await compareStock(8,0);
  const entries=(await s('/admin/manage/cash')).filter(row=>row.id===paid.code);
  assert.equal(entries.length,2);
  assert.equal(entries.reduce((total,row)=>total+row.amount,0),0);
  assert.ok(entries.find(row=>row.kind==='receipt').simulated);
  const buyer=(await s('/admin/manage/users')).find(row=>String(row.id)===String(user.id));
  assert.equal(buyer.purchases,0);
  assert.equal(Number(buyer.spent),0);
  const orders=await a('/account/orders');
  assert.equal(orders.find(row=>row.code===paid.code).paymentStatus,'refunded');
  assert.equal(await stock(),8);
});

test('Tiếp nhận danh mục cũ không ghi đè giá và không xóa bộ quà',async()=>{
  await pool.query("DELETE FROM schema_migrations WHERE filename LIKE 'seeds/demo/%'");
  await pool.query("INSERT INTO gift_sets(id,name) VALUES ('GIFT-01','Giữ lại') ON CONFLICT DO NOTHING");
  await pool.query("UPDATE product_variants SET price=125000 WHERE id='TL-001-DEFAULT'");
  await run(pool,'migrate');
  await run(pool,'demo',['--adopt-catalog']);
  await run(pool,'demo');
  assert.equal((await pool.query("SELECT price FROM product_variants WHERE id='TL-001-DEFAULT'")).rows[0].price,125000);
  assert.equal((await pool.query("SELECT id FROM gift_sets WHERE id='GIFT-01'")).rowCount,1);
  assert.equal((await status(pool)).adopted.size,demo.length);
});

test('Đăng xuất quản trị riêng vẫn giữ phiên khách và đổi mật khẩu thật',async()=>{
  const client=session(), other=session();
  const user={name:'QA Lenly',email:'sessions@example.invalid',password:randomUUID()};
  await client('/account/register',user,201);
  await other('/account/login',user);
  await client('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  await client('/admin/logout',{});
  await client('/admin/orders',undefined,401);
  assert.equal((await client('/account')).email,user.email);
  const newPassword=randomUUID();
  await client('/account/password',{currentPassword:randomUUID(),newPassword},401);
  await client('/account/password',{currentPassword:user.password,newPassword});
  await other('/account',undefined,401);
  await client('/account/logout',{});
  await client('/account/login',user,401);
  await client('/account/login',{...user,password:newPassword});
  assert.equal((await client('/account')).email,user.email);
});

test('OTP email có hạn, giới hạn nhập sai, dùng một lần và thu hồi phiên', async t => {
  const client = session();
  const user = {name:'Lenly QA',email:'otp@example.invalid',password:randomUUID()};
  const mail = [];
  const brevo = process.env.LENLY_BREVO_API_KEY;
  delete process.env.LENLY_BREVO_API_KEY;
  t.after(() => { if (brevo) process.env.LENLY_BREVO_API_KEY = brevo; });
  const gmail = process.env.LENLY_OTP_GMAIL;
  delete process.env.LENLY_OTP_GMAIL;
  t.after(() => { if (gmail) process.env.LENLY_OTP_GMAIL = gmail; });
  const old = [process.env.M3_SMTP_HOST,process.env.M3_SMTP_FROM];
  t.after(() => ['M3_SMTP_HOST','M3_SMTP_FROM'].forEach((key,i) => {
    if (old[i] === undefined) delete process.env[key]; else process.env[key] = old[i];
  }));
  t.mock.method(require('nodemailer'),'createTransport',()=>({sendMail:async message=>mail.push(message)}));
  const forgot = '/account/forgot-password', reset = '/account/reset-password';
  const {email} = user;
  await client('/account/register',user,201);
  delete process.env.M3_SMTP_HOST;
  await client(forgot,{email},503);
  process.env.M3_SMTP_HOST = 'localhost';
  process.env.M3_SMTP_FROM = 'demo@example.invalid';
  await client(forgot,{email:'missing@example.invalid'},400);
  assert.equal(mail.length,0);
  assert.deepEqual(await client(forgot,{email}),{accepted:true});
  await client(forgot,{email},429);
  assert.equal(mail.length,1);
  assert.equal(mail[0].to.address,email);
  const codeOf = () => mail.at(-1).text.match(/\d{6}/)[0];
  const expired = () => pool.query("UPDATE shop_password_resets SET requested_at=now()-interval '6 minutes' WHERE account_id=(SELECT id FROM shop_accounts WHERE email=$1)",[email]);
  const newPassword = randomUUID();
  await expired();
  await client(reset,{email,newPassword,code:codeOf()},400);
  await client(forgot,{email});
  const wrong = codeOf()==='111111'?'222222':'111111';
  for (let i=0;i<5;i++) await client(reset,{email,newPassword,code:wrong},400);
  await client(reset,{email,newPassword,code:codeOf()},400);
  await expired();
  await client(forgot,{email});
  const data = {email,newPassword,code:codeOf()};
  await client(reset,data);
  await client(reset,data,400);
  await client('/account',undefined,401);
  await client('/account/login',user,401);
  await client('/account/login',{email,password:newPassword});
});

test('Quản trị nhập đúng vẫn đăng nhập được sau sáu lần sai cùng IP', async () => {
  const admin = session();
  for (let i = 0; i < 6; i++) {
    await admin('/admin/login', { password: 'invalid' }, 401);
  }
  await admin('/admin/login', { password: process.env.M3_ADMIN_PASSWORD });
  await admin('/admin/logout', {});
});

test('Khách nhập đúng vẫn đăng nhập được sau sáu lần sai cùng IP', async () => {
  const customer = session();
  const user = { name: 'Khách thử', email: 'retry@example.invalid', password: randomUUID() };
  await customer('/account/register', user, 201);
  await customer('/account/logout', {});
  for (let i = 0; i < 6; i++) {
    await customer('/account/login', { email: user.email, password: 'invalid' }, 401);
  }
  await customer('/account/login', user);
  await customer('/account/logout', {});
});

test('Admin quản lý mẫu bộ quà từ main và giữ đúng số lượng biến thể', async () => {
  const api = session();
  const route = '/admin/manage/gifts';
  const body = {id:'GIFT-TEST',name:'Bộ thử',isActive:true,items:[{variantId:'KC-001-DEFAULT',quantity:1}]};
  await api(route,body,401);
  await api('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  await api(route,body);
  const load = async () => (await api(route)).find(row=>row.id===body.id);
  assert.deepEqual((await load()).items,body.items);
  const items = [{variantId:'KC-001-DEFAULT',quantity:2}];
  await api(route,{...body,items});
  assert.deepEqual((await load()).items,items);
});

test('Địa chỉ mặc định tách theo tài khoản, lưu khi đặt hàng và giữ nguyên đơn cũ',async()=>{
  const a=session(), b=session();
  const user=await a('/account/register',{name:'Khách A',email:'book-a@example.invalid',password:randomUUID()},201);
  await b('/account/register',{name:'Khách B',email:'book-b@example.invalid',password:randomUUID()},201);
  const entry={recipient:'Khách A',areaId:'province-79',phone:'0900000000',address:'12 Đường A'};
  const path='/account/addresses';
  const first=await a(path,entry,201);
  assert.equal(first.is_default,true);
  await a(path,entry,201);
  assert.equal((await a(path)).length,1);
  assert.deepEqual(await b(path),[]);
  await b(path,{id:first.id,defaultOnly:true},404);
  await b(path,{...entry,id:first.id},400);
  await b(path+'/remove',{id:first.id},404);
  const body={...entry,address:'34 Đường B',items:[{variantId:'KC-001-DEFAULT',quantity:1}],
    paymentMethod:'cod',checkoutAccountId:user.id,saveAddress:true,makePrimary:true};
  const quote=await a('/cod/quote',body);
  const payload={...body,quoteVersion:quote.quoteVersion,requestKey:randomUUID()};
  await a('/cod/orders',{...payload,quoteVersion:'0'.repeat(64)},409);
  assert.equal((await a(path)).length,1);
  const order=await a('/cod/orders',payload,201);
  await a('/cod/orders',payload,201);
  assert.equal((await a(path+'?recent=1'))[0].address,body.address);
  assert.deepEqual(await b(path+'?recent=1'),[]);
  const list=await a(path);
  assert.equal(list.length,2);
  assert.equal(list[0].address,body.address);
  assert.equal(list[0].is_default,true);
  assert.equal(list[1].is_default,false);
  await a(path,{...entry,address:'99 Đường C',id:list[0].id},201);
  await a(path,{id:first.id,defaultOnly:true},201);
  assert.equal((await a(path))[0].id,first.id);
  await a(path+'/remove',{id:first.id});
  assert.equal((await a(path))[0].is_default,true);
  assert.equal((await pool.query('SELECT address FROM cod_orders WHERE code=$1',[order.code])).rows[0].address,body.address);
  assert.deepEqual(await b(path),[]);
});

test('Phân quyền ngay cả khi chưa mua, kiểm tra lại quyền trên phiên hiện tại', async () => {
  const owner=session(), employee=session();
  await owner('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  await employee('/account/register',{name:'Nhân viên',email:'staff-test@example.invalid',password:randomUUID()},201);
  const [row]=await owner('/admin/manage/users?q=staff-test');
  assert.equal(row.purchases,0);
  assert.equal(row.signed_in,true);
  const grant=staffRole=>owner('/admin/manage/users',{id:row.id,role:'customer',staffRole,isActive:true});
  await employee('/admin/access',null,401);
  await grant('sales');
  await employee('/admin/orders');
  await employee('/admin/manage/users',{id:row.id,role:'admin'},403);
  await employee('/admin/manage/users',null,403);
  await grant('stock');
  await employee('/admin/manage/variants');
  await employee('/admin/orders',null,403);
  assert.equal((await employee('/admin/revision?access=1')).sections.includes('dashboard'),false);
  await grant('manager');
  assert.ok((await employee('/admin/revision?access=1')).sections.includes('dashboard'));
  await employee('/admin/manage/dashboard');
  await employee('/admin/manage/users',null,403);
  await grant(null);
  await employee('/admin/access',null,401);
});

test('Admin preview adds sample orders only to the selected read',async()=>{
  const staff=session();
  await staff('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const path='/admin/manage/dashboard?from=2026-12-01&to=2026-12-31';
  const before=await staff(path);
  const [mixed,real]=await Promise.all([staff(path+'&presentation=1'),staff(path)]);
  assert.equal(Number(real.orders),Number(before.orders));
  assert.equal(Number(mixed.orders)-Number(real.orders),99);
  const total=report=>report.daily.reduce((a,d)=>a+Number(d.revenue),0);
  assert.equal(total(mixed)-total(real),50000000);
  assert.equal(total(await staff(path)),total(real));
});

test('Đặt làm từ admin, duyệt báo giá, cọc, giao và ghi nhận một lần',async()=>{
  const a=session(),admin=session();
  const email='customqa@example.invalid';
  await a('/account/register',{name:'Khách đặt làm',email,password:randomUUID()},201);
  await admin('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const date=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
  const body={email,areaId:'province-79',recipient:'Khách thử',phone:'0900000000',address:'Địa chỉ mẫu',
    requestedDate:date,variantId:'KC-002-DEFAULT',quantity:2,subject:'Hoa cúc',color:'Trắng',size:'5 cm'};
  const {id}=await admin('/admin/custom/new',body,201);
  const path='/admin/custom/'+id, own='/custom/requests/'+id;
  assert.equal((await a(own)).request.id,id);
  const quote=await admin(path+'/review',{action:'quote',unitPrice:45000,promisedDate:date});
  assert.equal(quote.subtotal,90000);
  assert.equal(quote.deposit,45000);
  await a(own+'/decision',{action:'accept',version:quote.version+1},409);
  await a(own+'/decision',{action:'accept',version:quote.version});
  await admin(path+'/progress',{action:'crafting'},409);
  const payment=await a('/payments/start',{kind:'deposit',requestId:id});
  const ticket=new URL(payment.url,origin).searchParams.get('ticket');
  await a('/payments/demo',{id:payment.id,ticket,outcome:'paid'});
  for(const action of ['crafting','packed','shipping'])await admin(path+'/progress',{action});
  await admin(path+'/progress',{action:'completed'},409);
  await admin(path+'/progress',{action:'completed',collected:true});
  await admin(path+'/progress',{action:'completed',collected:true},409);
  const receipts=(await admin('/admin/manage/cash')).filter(r=>r.id===id);
  assert.equal(receipts.length,2);
  assert.equal(receipts.find(r=>r.kind==='deposit').amount,quote.deposit);
  assert.equal(receipts.find(r=>r.kind==='receipt').amount,quote.subtotal+quote.shipping_fee-quote.deposit);
  assert.equal(receipts.find(r=>r.kind==='receipt').simulated,false);
  assert.equal(receipts.find(r=>r.kind==='deposit').simulated,true);
  const {order}=await a(own);
  assert.equal(order.status,'completed');
  assert.equal(order.paid_amount,quote.subtotal+quote.shipping_fee);
  const {rows:[row]}=await pool.query("SELECT estimated_cost FROM custom_orders WHERE request_id=$1",[id]);
  assert.ok(row.estimated_cost>0);
});

test('Chat lưu hội thoại, cô lập tài khoản và yêu cầu xác nhận cập nhật đơn', async () => {
  const guest = session(), customer = session(), other = session(), staff = session();
  await guest('/support', undefined, 401);
  const user = {name:'Khách chat',email:'chat@example.invalid',password:randomUUID()};
  await customer('/account/register',user,201);
  await other('/account/register',{...user,email:'chat-other@example.invalid'},201);
  await other('/admin/support',undefined,401);
  await staff('/admin/login',{password:process.env.M3_ADMIN_PASSWORD});
  const cart = {items:[{variantId:'KC-002-DEFAULT',quantity:1}],areaId:'province-79',
    recipient:user.name,phone:'0900000000',address:'Địa chỉ mẫu',paymentMethod:'cod'};
  const quote = await customer('/cod/quote',cart);
  const order = await customer('/cod/orders',{...cart,quoteVersion:quote.quoteVersion,requestKey:randomUUID()},201);
  const thread = randomUUID();
  const body = {body:'Xin đổi địa chỉ nhận hàng',requestId:randomUUID(),productId:'KC-002',orderCode:order.code};
  await other('/support/'+randomUUID(), body, 404);
  await customer('/support/'+thread, body);
  await customer('/support/'+thread, body);
  await other('/support/'+thread, undefined, 404);
  assert.equal((await customer('/support')).threads[0].orderCode,order.code);
  const salesperson = session(), warehouse = session();
  async function grantRole(client, role) {
    const email = 'chat-' + role + '@example.invalid';
    await client('/account/register',{name:'Nhân viên thử',email,password:randomUUID()},201);
    const [account] = await staff('/admin/manage/users?q='+encodeURIComponent(email));
    await staff('/admin/manage/users',{id:account.id,role:'customer',staffRole:role,isActive:true});
  }
  await grantRole(salesperson,'sales');
  await grantRole(warehouse,'stock');
  assert.ok((await salesperson('/admin/access')).sections.includes('support'));
  assert.ok(!(await warehouse('/admin/access')).sections.includes('support'));
  await warehouse('/admin/support',undefined,403);
  const path = '/admin/support/'+thread;
  const view = await salesperson(path);
  assert.equal(view.messages.length,1);
  assert.equal(view.customerEmail,user.email);
  assert.equal(view.orderStatus,'pending');
  assert.equal(view.orderItems.length,1);
  const first = (await salesperson('/admin/support')).find(row=>row.id===thread);
  assert.equal(first.productId,'KC-002');
  assert.equal(first.unread,true);
  await warehouse(path+'/read',{messageId:view.messages[0].id},403);
  await salesperson(path+'/read',{messageId:view.messages[0].id});
  assert.equal((await salesperson('/admin/support')).find(row=>row.id===thread).unread,false);
  assert.equal((await staff('/admin/support')).find(row=>row.id===thread).unread,true);
  await customer('/support/'+thread,{body:'Thông tin bổ sung',requestId:randomUUID()});
  assert.equal((await salesperson('/admin/support')).find(row=>row.id===thread).unread,true);
  await staff(path,{body:'Shop đã nhận được yêu cầu',requestId:randomUUID()});
  const update = {...cart,address:'123 Nguyễn Huệ'};
  await staff(path+'/recipient',update,400);
  assert.equal((await staff(path)).address,cart.address);
  await warehouse(path+'/recipient',{...update,confirmed:true},403);
  await salesperson(path+'/recipient',{...update,confirmed:true});
  assert.equal((await staff(path)).address,update.address);
  const reloaded = await customer('/support/'+thread);
  assert.deepEqual(reloaded.messages.map(message=>message.role),['customer','customer','staff','system']);
  assert.equal('address' in reloaded,false);
  await pool.query("UPDATE cod_orders SET status='shipping' WHERE code=$1",[order.code]);
  await staff(path+'/recipient',{...cart,confirmed:true},409);

  const png = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aNvsAAAAASUVORK5CYII=';
  const image = { mime:'image/png', data:png };
  const photo = { requestId:randomUUID(), image };
  await customer('/support/'+thread,{...photo,image:{...image,mime:'image/jpeg'}},400);
  await customer('/support/'+thread,photo);
  await customer('/support/'+thread,photo);
  await customer('/support/'+thread,{...photo,body:'Thay nội dung cùng mã gửi'},409);
  const withImage = (await customer('/support/'+thread)).messages.filter(message=>message.hasImage);
  assert.equal(withImage.length,1);
  const imagePath = '/images/'+withImage[0].id;
  await other('/support/'+thread+imagePath,undefined,404);
  await guest('/support/'+thread+imagePath,undefined,401);
  await warehouse(path+imagePath,undefined,403);
  for (const [read, url] of [[customer,'/support/'+thread+imagePath],[salesperson,path+imagePath]]) {
    const response = await read(url,undefined,200,true);
    assert.equal(response.headers.get('content-type'),'image/png');
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('base64'),png);
  }
  assert.equal((await salesperson('/admin/support')).find(row=>row.id===thread).preview,'Ảnh đính kèm');
});
