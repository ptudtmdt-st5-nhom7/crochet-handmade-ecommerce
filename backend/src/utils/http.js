// Kiểm tra lỗi kết nối hoặc truy vấn PostgreSQL.
function isDatabaseUnavailable(error) {
  const unavailableCodes = [
    "08000",
    "08001",
    "08003",
    "08006",
    "08004",
    "57P01",
    "53300",
    "ECONNREFUSED",
    "ETIMEDOUT",
    "ECONNRESET",
    "57014",
  ];

  return (
    unavailableCodes.includes(error.code) ||
    /timeout|connection terminated|connection refused/i.test(
      error.message || ""
    )
  );
}

// Phản hồi lỗi theo cấu trúc thống nhất.
function sendError(res, status, code, message) {
  return res.status(status).json({
    error: {
      code,
      message,
    },
  });
}
module.exports = { isDatabaseUnavailable, sendError };
