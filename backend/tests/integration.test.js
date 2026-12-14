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
  server = require('../src/app').createApp(pool).listen(0,'127.0.0.1');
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
  return async (route, body, expected = 200) => {
    const cookie = [...cookies.values()].join('; ');
    const res = await fetch(origin + '/api/order-flow' + route, {
      method:body ? 'POST' : 'GET', headers:{'Content-Type':'application/json',cookie},
      body:body && JSON.stringify(body)
    });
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
      await staff(route+'/confirm',{});
      for (const action of ['preparing','shipping','completed']) {
        await staff(route+'/status',{action,collected:true});
      }
      assert.equal((await staff(route)).status,'completed');
      const review = {rating:5, comment:'Đánh giá thử',orderCode:order.code};
      await customer('/products/KC-001/reviews',review,201);
      await customer('/products/KC-001/reviews',review,409);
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
  const one=await place('cod'),two=await place('cod');
  assert.equal(await stock(),0);
  await s('/admin/manage/variants',{...variant,stock:4},409);
  await a('/account/orders/'+one.code+'/cancel',{reason:'Đổi ý'});
  assert.equal(await stock(),4);
  const route='/admin/orders/'+two.code;
  await s(route+'/confirm',{});
  for(const action of ['preparing','shipping','delivery_failed','cancelled','return_stock']){
    await s(route+'/status',{action,reason:'Khách hủy',checked:true});
  }
  await s(route+'/status',{action:'return_stock',checked:true},409);
  assert.equal(await stock(),8);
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
  delete process.env.M3_SMTP_HOST;
  await client(forgot,{email},503);
  process.env.M3_SMTP_HOST = 'localhost';
  process.env.M3_SMTP_FROM = 'demo@example.invalid';
  await client('/account/register',user,201);
  const unknown = await client(forgot,{email:'missing@example.invalid'});
  assert.equal(mail.length,0);
  assert.deepEqual(await client(forgot,{email}),unknown);
  await client(forgot,{email});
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
