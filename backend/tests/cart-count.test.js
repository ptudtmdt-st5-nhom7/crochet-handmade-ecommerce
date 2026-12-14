const {test} = require('node:test');
const assert = require('node:assert/strict');

test('Giỏ phân biệt món lẻ, số bộ và phụ kiện gói quà', async () => {
  const memory = new Map();
  Object.defineProperty(globalThis, 'localStorage', {configurable:true, value:{
    getItem:key=>memory.get(key) ?? null, setItem:(key,v)=>memory.set(key,v), removeItem:key=>memory.delete(key)
  }});
  const {usePurchaseCatalog} = await import('../../frontend/js/services/purchase-catalog.js');
  const cart = await import('../../frontend/js/services/cart.js');
  const products = ['moc-khoa','goi-qua-hop','goi-qua-no','goi-qua-thiep'].map((category,i)=>{
    const id = ['KC-001','GQ-001','GQ-003','GQ-005'][i];
    return {id,name:id,category,variants:[{id:id+'-DEFAULT',price:[45000,15000,5000,5000][i],stockQuantity:30}]};
  });
  usePurchaseCatalog(products);
  assert.ok(cart.addSingle('KC-001',7).ok);
  assert.equal(cart.getCartSummary().totalQuantity,7);
  assert.ok(cart.addSingle('KC-001',3).ok);
  assert.equal(cart.getCartSummary().totalQuantity,10);
  cart.removeCartLine(cart.getCart().lines[0].lineId);
  const items = products.map(({id},i)=>({productId:id,quantity:i===0?7:1}));
  const result=cart.addGiftSet({giftSetId:'GIFT-TU-CHON',name:'Bộ thử',budget:400000,items});
  assert.ok(result.ok,result.message);
  assert.equal(cart.getCartSummary().totalAmount,340000);
  assert.equal(cart.getCartSummary().totalQuantity,7);
  assert.equal(cart.getCartSummary().packagingQuantity,3);
  assert.ok(cart.setGiftQuantity(cart.getCart().lines[0].lineId,2).ok);
  assert.equal(cart.getCartSummary().totalQuantity,14);
  assert.equal(cart.getCartSummary().packagingQuantity,6);
  assert.equal(cart.getCartSummary().totalAmount,680000);
  assert.ok(cart.addSingle('GQ-001',1).ok);
  assert.equal(cart.getCartSummary().totalQuantity,15);
  assert.equal(cart.getCartSummary().totalAmount,695000);
  const restored = await import('../../frontend/js/services/cart.js?reload');
  assert.equal(restored.getCartSummary().totalQuantity,15);
  const placed = restored.getCart().lines.filter(line=>line.type==='gift');
  assert.ok(restored.removePurchasedLines(placed).ok);
  assert.equal(restored.getCartSummary().totalQuantity,1);
  assert.equal(restored.getCartSummary().packagingQuantity,0);
});

test('Hai tab, giỏ riêng từng tài khoản, mua một phần và đổi biến thể', async () => {
  const memory = new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)
  }});
  const storage = await import('../../frontend/js/utils/storage.js');
  const {switchShopper} = await import('../../frontend/js/utils/shopper.js');
  const history = await import('../../frontend/js/components/product-shelf.js');
  const {usePurchaseCatalog} = await import('../../frontend/js/services/purchase-catalog.js');
  usePurchaseCatalog(['KC-001','KC-002'].map(id=>({id,variants:[{id:id+'-DEFAULT',price:5000,stockQuantity:40}]})));
  const a = await import('../../frontend/js/services/cart.js?tab=A');
  const b = await import('../../frontend/js/services/cart.js?tab=B');
  assert.ok(a.addSingle('KC-001',7).ok);
  assert.ok(b.addSingle('KC-002',3).ok);
  assert.equal(a.getCartSummary().totalQuantity,10);
  storage.enterAccount({id:1,role:'customer'});
  history.recordProductView('KC-001');
  const old = a.getCart().lines;
  assert.ok(a.removePurchasedLines(old,[{variantId:'KC-001-DEFAULT',quantity:4},{variantId:'OTHER',quantity:1}]).ok);
  assert.deepEqual(b.getCart().lines.map(l=>l.quantity),[3,3]);
  switchShopper(null);
  assert.equal(a.getCartSummary().totalQuantity,0);
  storage.enterAccount({id:2,role:'customer'});
  assert.equal(a.getCartSummary().totalQuantity,0);
  assert.deepEqual(history.readViewedProductIds(),[]);
  switchShopper(null);
  b.addSingle('KC-002',1);
  storage.enterAccount({id:1,role:'customer'});
  assert.deepEqual(history.readViewedProductIds(),['KC-001']);
  assert.equal(a.getCartSummary().totalQuantity,7);
  switchShopper(null);
});

test('Trang có giỏ hàng giữ trống số lượng đến khi xác định được người dùng', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.resolve(__dirname, '../../frontend');
  const pages = ['index.html', ...fs.readdirSync(path.join(root, 'pages'))
    .filter(file => file.endsWith('.html') && file !== 'admin.html')
    .map(file => 'pages/' + file)];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    assert.ok(html.includes('data-cart-count></span>'), page);
    assert.ok(html.split('</head>')[0].includes('js/utils/shopper.js'), page);
  }
});
