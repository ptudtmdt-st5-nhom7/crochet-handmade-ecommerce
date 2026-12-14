const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Danh mục dự phòng dùng cùng giá và tồn với mẫu, ưu tiên dữ liệu máy chủ', async () => {
  const { products } = await import('../../frontend/js/data/products.js');
  const { sampleCatalog } = await import('../../frontend/js/data/sample-catalog.js');
  const { getPurchaseItem, usePurchaseCatalog } = await import('../../frontend/js/services/purchase-catalog.js');
  assert.equal(sampleCatalog.length, 42);
  assert.ok(products.length >= 8);
  for (const product of products) {
    const source = sampleCatalog.find(item => item.id === product.id);
    const variant = source.variants.find(item => item.id === product.id + '-DEFAULT') ?? source.variants[0];
    assert.equal(product.price, variant.price);
    assert.equal(product.stockDemo, variant.stockQuantity);
  }
  const id = 'KC-001';
  usePurchaseCatalog([{ id, variants: [{ id: id + '-DEFAULT', price: 12345, stockQuantity: 3 }] }]);
  assert.equal(getPurchaseItem({ productId: id }).price, 12345);
  assert.equal(getPurchaseItem({ productId: id }).stockDemo, 3);
  assert.equal(getPurchaseItem({ productId: 'KC-002' }), null);
});
