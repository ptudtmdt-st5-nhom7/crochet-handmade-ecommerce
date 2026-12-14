const test = require('node:test');
const assert = require('node:assert/strict');
const { aggregateCartItems, cartInput, phoneValue } = require('../src/validators/order');
const { shippingFee } = require('../src/services/pricing');
const { readdirSync, readFileSync, existsSync } = require('node:fs');
const path = require('node:path');

test('Gộp số lượng món lẻ và món trong bộ quà', () => {
  const item = { variantId:'KC-001-DEFAULT', quantity:2 };
  const cart = cartInput({areaId:'province-79',items:[item],
    gifts:[{giftSetId:'CUSTOM',setQuantity:3,items:[item]}]});
  assert.deepEqual(aggregateCartItems(cart), [{...item,quantity:8}]);
  assert.throws(() => cartInput({areaId:'province-79',items:[{...item,quantity:-1}]}));
});

test('Miễn phí từ 300.000 đồng và chuẩn hóa điện thoại', () => {
  assert.equal(shippingFee({zone:'inner'},299999),20000);
  assert.equal(shippingFee({zone:'other'},300000),0);
  assert.equal(phoneValue('+84 900 000 000'),'0900000000');
  assert.equal(phoneValue('abc'),'');
});

test('Tất cả import JS tương đối kể cả import động đều có file đích', () => {
  const root = path.resolve(__dirname,'../../frontend/js');
  for (const name of readdirSync(root,{recursive:true}).filter(f=>f.endsWith('.js'))) {
    const file = path.join(root,name);
    for (const [,relative] of readFileSync(file,'utf8').matchAll(/(?:from\s*|import\s*\(?\s*)['"](\.[^'"]+\.js)['"]/g)) {
      assert.ok(existsSync(path.resolve(path.dirname(file),relative)), name + ' -> ' + relative);
    }
  }
});
