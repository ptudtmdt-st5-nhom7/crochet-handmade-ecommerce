# Kiến trúc Lenly

```mermaid
flowchart LR
  A[Trình duyệt] -->|HTML CSS JS| B[Express]
  A -->|HTTP JSON| B
  B --> C[Router]
  C --> D[Controller]
  D --> E[Service]
  E --> F[Repository]
  F -->|pg| G[(PostgreSQL)]
  H[pgAdmin] --> G
```

Sơ đồ theo luồng sản phẩm. Từ `frontend/pages/products.html`, `frontend/js/pages/products-page.js` dùng `api/product-api.js` và `services/purchase-catalog.js` trong frontend/js. Mở Network để xem GET /api/products.

Trong backend/src, `app.js` gắn `routes/products.js` với `controllers/product.controller.js`. Controller kiểm tra mã và trả HTTP. `services/products.js` chọn danh sách hoặc chi tiết. `repositories/product.repository.js` truy vấn danh mục, biến thể đang bán, giá và tồn. Pool nằm trong `config/db.js`. Các luồng cũ như đặt làm và thanh toán còn một số truy vấn trong service để giữ giao dịch nghiệp vụ.

`middlewares/auth.js` kiểm tra phiên khách. Quyền Admin được kiểm tra trong routes/orders.js. `validators/order.js` kiểm tra đầu vào. `middlewares/error.js` xử lý lỗi chung. Trình duyệt chỉ nhận tài nguyên công khai từ frontend và kết quả API.

Local chạy Express và PostgreSQL trên cùng máy, hai cổng khác nhau. pgAdmin là công cụ quản trị. Trên môi trường nhóm, GitHub chứa code, Render phục vụ web và Neon lưu dữ liệu. Push mã nguồn không sao chép database local.

## Trang web và thanh toán

Trong `backend/src/`, `routes/pages.js` phục vụ trang và tài nguyên, giữ các URL cũ và kiểm tra phiên trước khi mở checkout. `config/payment.js` xác định chế độ. `services/payments.js` tạo giao dịch, xác minh phản hồi và cập nhật đơn. `integrations/vnpay-query.js` truy vấn kết quả Sandbox khi cần đối soát.
