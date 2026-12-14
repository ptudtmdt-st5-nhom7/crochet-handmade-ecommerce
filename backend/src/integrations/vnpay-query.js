const { createHmac, randomUUID, timingSafeEqual } = require("node:crypto");
const { isIP } = require("node:net");

const requestFields = [
  "vnp_RequestId", "vnp_Version", "vnp_Command", "vnp_TmnCode", "vnp_TxnRef",
  "vnp_TransactionDate", "vnp_CreateDate", "vnp_IpAddr", "vnp_OrderInfo",
];
const responseFields = [
  "vnp_ResponseId", "vnp_Command", "vnp_ResponseCode", "vnp_Message", "vnp_TmnCode", "vnp_TxnRef",
  "vnp_Amount", "vnp_BankCode", "vnp_PayDate", "vnp_TransactionNo", "vnp_TransactionType",
  "vnp_TransactionStatus", "vnp_OrderInfo", "vnp_PromotionCode", "vnp_PromotionAmount",
];

const vietnamTime = value => new Date(+new Date(value) + 7 * 3600_000)
  .toISOString().slice(0,19).replace(/\D/g,"");

function signature(fields, data, secret) {
  const payload = fields.map(field => data[field] ?? "").join("|");
  return createHmac("sha512", secret).update(payload).digest();
}

async function querySuccessfulPayment(payment, { merchant, secret }, serverIp) {
  const reference = payment.id.replaceAll("-", "");
  const ip = serverIp?.replace(/^::ffff:/, "") ?? "";
  const request = {
    vnp_RequestId: randomUUID().replaceAll("-", ""),
    vnp_Version: "2.1.0",
    vnp_Command: "querydr",
    vnp_TmnCode: merchant,
    vnp_TxnRef: reference,
    vnp_TransactionDate: vietnamTime(payment.createdAt),
    vnp_CreateDate: vietnamTime(Date.now()),
    vnp_IpAddr: isIP(ip) ? ip : "127.0.0.1",
    vnp_OrderInfo: "Kiem tra thanh toan don Lenly " + reference,
  };
  request.vnp_SecureHash = signature(requestFields, request, secret).toString("hex");

  const response = await fetch("https://sandbox.vnpaytest.vn/merchant_webapi/api/transaction", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(4500),
    redirect: "error",
  });
  if (!response.ok) return null;
  const result = await response.json();
  if (result?.vnp_ResponseCode !== "00" || result.vnp_TransactionStatus !== "00"
    || result.vnp_TransactionType !== "01" || result.vnp_TmnCode !== merchant
    || (result.vnp_Command != null && result.vnp_Command !== "querydr") || result.vnp_TxnRef !== reference
    || !/^\d{1,14}$/.test(String(result.vnp_Amount)) || Number(result.vnp_Amount) !== payment.amount * 100
    || !/^\d{1,15}$/.test(String(result.vnp_TransactionNo))
    || typeof result.vnp_SecureHash !== "string" || !/^[a-f0-9]{128}$/i.test(result.vnp_SecureHash)) {
    return null;
  }
  if (!responseFields.every(field => result[field] == null || ["string", "number"].includes(typeof result[field]))
    || !timingSafeEqual(Buffer.from(result.vnp_SecureHash, "hex"), signature(responseFields, result, secret))) {
    return null;
  }
  return String(result.vnp_TransactionNo);
}

module.exports = { querySuccessfulPayment, vietnamTime };
