# Tra cứu API Lenly

Mở F12 → Network → Fetch/XHR, tải lại trang và mở Response. Đường dẫn dưới đây dùng chung máy chủ với giao diện.

| GET | Mục đích |
|---|---|
| `/health` | Kiểm tra tiến trình Express |
| `/health/db` | Xem tên database đang kết nối và thời gian truy vấn |
| `/api/products` | Danh sách sản phẩm trong data |
| `/api/products/KC-001` | Chi tiết một sản phẩm và các biến thể |

Ví dụ trong Console của trang Local, chạy `fetch('/api/products').then(r => r.json()).then(r => console.table(r.data))`.

## Đơn hàng, tài khoản và quản trị

Ghép tiền tố `/api/order-flow` vào từng đường dẫn. Thay :id, :code, :section bằng giá trị tương ứng. Ví dụ `POST /api/order-flow/admin/manage/categories` nhận `{"id":"tap-demo","name":"Danh mục thử"}` khi có phiên Admin. Các POST gửi JSON cùng nguồn. Phiên xác thực dùng cookie. Không chép cookie vào tài liệu.

| HTTP | Đường dẫn sau tiền tố | File trong backend/src/routes |
|---|---|---|
| GET | `/shipping-areas` | orders.js |
| GET | `/gift-sets` | orders.js |
| POST | `/cod/quote` | orders.js |
| POST | `/cod/orders` | orders.js |
| POST | `/cod/lookup` | orders.js |
| POST | `/cod/cancel` | orders.js |
| POST | `/admin/login` | orders.js |
| POST | `/admin/logout` | orders.js |
| GET | `/admin/orders` | orders.js |
| GET | `/admin/orders/:code` | orders.js |
| POST | `/admin/orders/:code/confirm` | orders.js |
| POST | `/account/register` | store.js |
| POST | `/account/login` | store.js |
| POST | `/account/logout` | store.js |
| GET | `/account` | store.js |
| POST | `/account/profile` | store.js |
| POST | `/account/password` | store.js |
| GET | `/account/addresses` | store.js |
| POST | `/account/addresses` | store.js |
| POST | `/account/addresses/remove` | store.js |
| GET | `/account/orders` | store.js |
| POST | `/account/orders/:code/cancel` | store.js |
| GET | `/custom/config` | store.js |
| GET | `/custom/templates` | store.js |
| GET | `/custom/requests` | store.js |
| POST | `/custom/requests` | store.js |
| GET | `/custom/requests/:id` | store.js |
| GET | `/custom/requests/:id/images/:imageId` | store.js |
| POST | `/custom/requests/:id/revise` | store.js |
| POST | `/custom/requests/:id/decision` | store.js |
| POST | `/custom/requests/:id/cancel` | store.js |
| GET | `/payments/config` | store.js |
| GET | `/payments/result` | store.js |
| POST | `/payments/reconcile` | store.js |
| POST | `/payments/start` | store.js |
| POST | `/payments/demo` | store.js |
| GET | `/payments/vnpay/ipn` | store.js |
| GET | `/admin/custom` | store.js |
| GET | `/admin/custom/:id` | store.js |
| GET | `/admin/custom/:id/images/:imageId` | store.js |
| POST | `/admin/custom/:id/review` | store.js |
| POST | `/admin/custom/:id/progress` | store.js |
| POST | `/admin/orders/:code/status` | store.js |
| GET | `/admin/manage/:section` | store.js |
| POST | `/admin/manage/categories/remove` | store.js |
| POST | `/admin/manage/products/remove` | store.js |
| POST | `/admin/manage/promotions/remove` | store.js |
| POST | `/admin/manage/:section` | store.js |
| GET | `/products/:id/reviews` | reviews.js |
| GET | `/products/:id/reviews/mine` | reviews.js |
| POST | `/products/:id/reviews` | reviews.js |

Đọc `error.code` và `error.message` khi có lỗi. 400 thường do sai dữ liệu, 401 thiếu phiên, 403 thiếu quyền hoặc sai nguồn, 404 không có tài nguyên, 409 xung đột nghiệp vụ, 503 dịch vụ chưa sẵn sàng. Xem ví dụ đăng nhập, báo giá, tạo đơn, xác nhận và đánh giá trong [kiểm thử tích hợp](../../backend/tests/integration.test.js).
