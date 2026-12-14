const { test } = require('node:test');
const assert = require('node:assert/strict');

test('Giỏ và thanh toán đếm len cân theo dòng, cuộn và phụ liệu theo số lượng', async () => {
  const memory = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: key => memory.delete(key)
  } });
  const { saveCart } = await import('../../frontend/js/utils/storage.js');
  const { sampleCatalog } = await import('../../frontend/js/data/sample-catalog.js');
  const { usePurchaseCatalog } = await import('../../frontend/js/services/purchase-catalog.js');
  const cart = await import('../../frontend/js/services/cart.js');
  const single = (productId, variantId, quantity) => ({
    lineId: 'single:' + variantId, type: 'single', productId, variantId, quantity
  });
  const lines = [
    single('VT-001', 'VT-001-DEFAULT', 4), // 20 g
    single('VT-001', 'VT-001-ROLL-10', 2),
    single('VT-003', 'VT-003-DEFAULT', 3)
  ];
  assert.ok(saveCart({ version: 1, lines }).ok);
  assert.equal(cart.updateCartBadge(), 6);
  usePurchaseCatalog(sampleCatalog);
  assert.equal(cart.updateCartBadge(), 6);
  assert.equal(cart.getCartSummary().totalAmount, 4 * 2000 + 2 * 4000 + 3 * 5000);
  assert.ok(cart.removePurchasedLines(lines, [{variantId:'VT-001-DEFAULT', quantity:2}]).ok);
  assert.equal(cart.getCart().lines[0].quantity, 2);
  assert.equal(cart.updateCartBadge(), 6);
  assert.equal(cart.getCartSummary().totalAmount, 2 * 2000 + 2 * 4000 + 3 * 5000);
  assert.ok(cart.addSingle('VT-002', 6, 'VT-002-DEFAULT').ok);
  assert.equal(cart.getCart().lines.at(-1).measuredYarn, true);
  assert.equal(cart.updateCartBadge(), 7);
  usePurchaseCatalog([]);
  assert.equal(cart.updateCartBadge(), 7);
});
