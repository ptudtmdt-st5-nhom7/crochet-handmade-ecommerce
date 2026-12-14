const { isDatabaseUnavailable, sendError } = require('../utils/http');

function handleError(error, req, res, next) {
  if (isDatabaseUnavailable(error)) return sendError(res, 503, 'DATABASE_UNAVAILABLE', 'Không thể kết nối cơ sở dữ liệu.');
  if (res.headersSent) return next(error);
  if (error.type === "entity.too.large") return sendError(res, 413, "BODY_TOO_LARGE", "Dữ liệu gửi lên vượt giới hạn.");
  if (error.type === "entity.parse.failed") return sendError(res, 400, "INVALID_JSON", "Dữ liệu gửi lên không hợp lệ.");
  console.error("Lenly:", error.code ?? error.name);
  sendError(res, 500, "INTERNAL_ERROR", "Đã xảy ra lỗi máy chủ.");
}
module.exports = handleError;
