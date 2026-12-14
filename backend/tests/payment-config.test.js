const test = require('node:test');
const assert = require('node:assert/strict');
const { paymentConfig } = require('../src/config/payment');

const local = { PGHOST: '127.0.0.1', M4_PAYMENT_MODE: 'demo' };
const disabled = { enabled: false, provider: null };

test('Mô phỏng chỉ dùng cho web và PostgreSQL trên máy cá nhân', () => {
  assert.deepEqual(paymentConfig(local), { enabled: true, provider: 'demo' });
  for (const override of [{ RENDER: 'true' }, { PGHOST: 'db.example.invalid' },
    { HOST: '0.0.0.0' }, { DATABASE_URL: 'postgres://db.example.invalid' }]) {
    assert.deepEqual(paymentConfig({ ...local, ...override }), disabled);
  }
});

test('VNPay chỉ bật khi đủ thông tin, không trả khóa qua API', () => {
  const env = { RENDER: 'true', M4_VNPAY_TMN_CODE: 'TEST0001',
    M4_VNPAY_HASH_SECRET: require('node:crypto').randomUUID(), M4_PUBLIC_ORIGIN: 'https://shop.example.invalid/' };
  assert.deepEqual(paymentConfig(env), { enabled: true, provider: 'vnpay' });
  for (const override of [{ M4_VNPAY_TMN_CODE: '' }, { M4_VNPAY_HASH_SECRET: '' },
    { M4_PUBLIC_ORIGIN: 'http://localhost:3000' }, { M4_PUBLIC_ORIGIN: 'https://shop.example.invalid/payment.html' }]) {
    assert.deepEqual(paymentConfig({ ...env, ...override }), disabled);
  }
});
