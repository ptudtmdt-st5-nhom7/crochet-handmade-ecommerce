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
