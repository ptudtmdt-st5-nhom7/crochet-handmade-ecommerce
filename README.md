# Lenly Crochet | Đồ án thương mại điện tử Nhóm 7

**Học phần:** Phát triển ứng dụng thương mại điện tử

**Đề tài:** Website kinh doanh sản phẩm móc len handmade, hỗ trợ phối quà theo ngân sách và liên hệ đặt làm theo mẫu.

Lenly Crochet giúp khách mua đồ len, vật tư hoặc bộ nguyên liệu, tự phối quà và theo dõi đơn. Cửa hàng dùng Lenly Studio để quản lý hàng hóa, tồn kho, đơn hàng, ưu đãi và kết quả kinh doanh.

[Mở cửa hàng trên Render](https://lenly-crochet-nhom7.onrender.com/) · [Mở Lenly Studio](https://lenly-crochet-nhom7.onrender.com/admin.html)

## Chức năng

- **Cửa hàng:** Tìm và lọc sản phẩm, chọn biến thể, quản lý giỏ, đặt COD hoặc thanh toán qua VNPay Sandbox, theo dõi đơn và đánh giá sau khi nhận.
- **Chọn quà:** Nhập ngân sách, tùy chỉnh bộ gợi ý và chọn hộp, nơ, thiệp.
- **Đặt làm:** Khách liên hệ qua Zalo. Gửi yêu cầu trực tuyến phụ thuộc cấu hình.
- **Lenly Studio:** Quản lý đơn, sản phẩm, tồn kho, voucher, hoàn tiền, phân quyền và doanh thu.

Máy chủ kiểm tra lại giá và tồn trước khi tạo đơn. Đơn còn hiệu lực giữ hàng, tồn vật lý giảm khi xuất giao, doanh thu được ghi nhận khi đơn hoàn thành.

## Phân công và đóng góp

Bảng dựa trên phân công của nhóm và minh chứng trong FINAL REPORT. Mỗi commit minh họa một phần việc.

| Thành viên | Phần phụ trách | Minh chứng |
|---|---|---|
| Nguyễn Quang Đức | Trưởng nhóm, điều phối nghiệp vụ, bộ quà và tổng hợp báo cáo. | `0b6978b` · Quản lý bộ quà mẫu |
| Đặng Đình Quyến | UI/UX khách hàng, trang chủ, danh mục, bộ lọc và chi tiết sản phẩm. | `d7a46c3` · CSS và bàn giao giao diện |
| Trần Quốc Bảo | Giỏ hàng, checkout, phí vận chuyển, áp voucher và đơn mua sẵn. | `9455eb7` · Giao diện và thao tác giỏ hàng |
| Nguyễn Anh Tuấn | Luồng đặt theo mẫu, báo giá và trang liên hệ. | `286bd7f` · Trang đặt làm và giới thiệu |
| Đỗ Trọng Khanh | Tài khoản, phân quyền và thanh toán thử. | `cf6f681` · Kết nối PostgreSQL và máy chủ |
| Nguyễn Thanh Nam | Schema, dữ liệu mẫu, biến thể, API sản phẩm và tích hợp. | `0ca1d54` · Nhận diện Admin và ảnh mua kèm |
| Nguyễn Đình Châu | Quản trị, voucher, Dashboard, kiểm thử và tổng hợp nhật ký AI. | `5fdc91f` · Kiểm tra danh mục qua API |

## Kiến trúc và cấu trúc mã nguồn

```text
Trình duyệt (HTML, CSS, JavaScript)
  → Express (routes, controllers, services)
  → PostgreSQL (truy vấn qua pg)

Local: Express và PostgreSQL trên máy cá nhân
Triển khai: Render chạy Express, Neon lưu PostgreSQL
```

| Thư mục | Vai trò |
|---|---|
| `frontend/` | Trang HTML, CSS, tài nguyên ảnh và JavaScript của cửa hàng, giỏ hàng và Lenly Studio. |
| `backend/` | `server.js` khởi động ứng dụng. `src/` định tuyến, xác thực và xử lý nghiệp vụ. `tests/` chứa các ca kiểm thử. |
| `database/` | Migration SQL, trình nạp dữ liệu cần thiết và dữ liệu trình bày. |
| `scripts/` | Kiểm tra môi trường, trình bày và bảo trì. |
| `docs/` | Đặc tả, tài liệu kiến trúc, sơ đồ và minh chứng chi tiết. |

| Muốn đọc luồng nào | Tệp nên mở trong repo |
|---|---|
| Product | `frontend/js/pages/products-page.js`, `frontend/js/pages/product-detail.js`, `frontend/js/services/purchase-catalog.js`, `backend/src/repositories/product.repository.js` |
| Cart | `frontend/js/pages/cart-page.js`, `frontend/js/services/cart.js`, `frontend/js/utils/storage.js` |
| Checkout | `frontend/js/pages/order-flow.js`, `backend/src/controllers/order.controller.js`, `backend/src/services/pricing.js`, `backend/src/services/orders.js` |
| Quản trị | `frontend/pages/admin.html`, `frontend/js/admin/`, `backend/src/services/admin.js` |

## Cài đặt và chạy local

**Yêu cầu:** Node.js từ 22.13 theo `package.json`, npm và PostgreSQL đang chạy. Có thể dùng Node.js 24 và PostgreSQL 18 cho môi trường thực hành.

1. Tạo một database PostgreSQL local trống, ví dụ `crochet_dev`.
2. Sao chép `backend/.env.example` sang `backend/.env`. Trên PowerShell dùng `Copy-Item backend/.env.example backend/.env` khi chưa có file cấu hình.
3. Điền các biến môi trường bên dưới. Chạy lệnh từ thư mục gốc repo.

| Biến | Giá trị hoặc cách đặt |
|---|---|
| `PGHOST`, `PGPORT`, `PGDATABASE` | Thường là `127.0.0.1`, `5432`, `crochet_dev`. |
| `PGUSER`, `PGPASSWORD` | Tài khoản PostgreSQL local có quyền trên database vừa tạo. |
| `M3_ADMIN_NAME`, `M3_ADMIN_PASSWORD` | Tên đăng nhập quản trị và mật khẩu riêng từ 12 ký tự. |
| `M4_PAYMENT_MODE` | Giữ `demo` để thử thanh toán local. |
| `PORT` | Mặc định `3000`. |

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run check
npm start
```

Mở `http://127.0.0.1:3000/` hoặc `http://127.0.0.1:3000/admin.html`. Để chạy lại, bật PostgreSQL và dùng `npm start`. Nếu cần dữ liệu trình bày, chạy `npm run db:demo` trên database thử đã cấu hình. Lệnh này ghi dữ liệu vào database đó. Chế độ `npm run presentation` trên cổng 3010 cần thêm database local `lenly_preview_151226`.

**Bảo mật cấu hình:** Giữ `backend/.env`, mật khẩu, khóa VNPay và khóa dịch vụ gửi OTP ngoài Git. Dùng tài khoản và dữ liệu thử khi demo.

## Kiểm thử

Chạy `npm run check` để kiểm tra cấu hình local. Chạy `npm test` bằng tài khoản PostgreSQL local có quyền `CREATEDB`. Bộ kiểm thử tự tạo và dọn database thử.

Đợt kiểm thử local ngày **15/12/2026** ghi nhận **34/34 ca tự động đạt**. OTP thật, mở Zalo trên thiết bị và thông báo VNPay qua mạng cần kiểm tra theo môi trường.

## Sử dụng AI

Tuấn dùng Gemini để phân tích yêu cầu và ChatGPT để phản biện, Bảo kiểm tra chéo. ChatGPT hỗ trợ nội dung và ảnh minh họa. Codex hỗ trợ triển khai và kiểm thử. Thành viên phụ trách xác minh đầu ra, Châu tổng hợp và Đức kiểm tra chéo. [Xem prompt, kết quả và quyết định của nhóm](AI_USAGE_LOG.md).
