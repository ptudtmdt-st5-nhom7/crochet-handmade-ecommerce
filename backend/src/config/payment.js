// Chỉ backend đọc khóa. API công khai chỉ trả trạng thái và tên phương thức.
const loopback = new Set(["localhost", "127.0.0.1", "::1"]);

function demoEnabled(env = process.env) {
  return env.M4_PAYMENT_MODE === "demo" && env.RENDER !== "true"
    && !env.DATABASE_URL && loopback.has(env.PGHOST)
    && loopback.has(env.HOST || "127.0.0.1");
}

function sandboxSettings(env = process.env) {
  const merchant = env.M4_VNPAY_TMN_CODE?.trim();
  const secret = env.M4_VNPAY_HASH_SECRET?.trim();
  const origin = env.M4_PUBLIC_ORIGIN?.trim();
  if (!/^[a-z0-9]{8}$/i.test(merchant ?? "") || !secret
      || /^(vnp_HashSecret|M4_VNPAY_HASH_SECRET)$/i.test(secret)
      || !origin || !URL.canParse(origin)) return null;
  const url = new URL(origin);
  if (url.protocol !== "https:" || url.username || url.password
      || url.pathname !== "/" || url.search || url.hash) return null;
  return { merchant, secret, url: url.origin };
}

function paymentConfig(env = process.env) {
  if (demoEnabled(env)) return { enabled: true, provider: "demo" };
  if (sandboxSettings(env)) return { enabled: true, provider: "vnpay" };
  return { enabled: false, provider: null };
}

module.exports = { demoEnabled, sandboxSettings, paymentConfig };
