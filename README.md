# Lenly Crochet

**Website bán đồ móc len handmade và công cụ vận hành cửa hàng.**

Khách có thể mua thành phẩm, vật tư và bộ nguyên liệu, phối quà theo ngân sách hoặc liên hệ đặt làm. **Lenly Studio** là trang dành cho cửa hàng, dùng để xử lý đơn, quản lý tồn kho và theo dõi doanh thu.

[Website demo](https://lenly-crochet-nhom7.onrender.com/) · [Lenly Studio](https://lenly-crochet-nhom7.onrender.com/admin.html) · [Chạy trên máy cá nhân](#chạy-trên-máy-cá-nhân)

<p align="center">
  <img src="frontend/assets/images/banners/lenly-hero-tho-va-hoa.png" alt="Ảnh minh họa thỏ len và bó hoa móc len của Lenly Crochet" width="360">
</p>

## Chức năng

| Khu vực | Nghiệp vụ |
|---|---|
| **Mua hàng** | Tìm và lọc sản phẩm, chọn biến thể, quản lý giỏ, nhận báo giá và đặt hàng bằng COD hoặc VNPay Sandbox. Khách theo dõi đơn và có thể đánh giá sau khi nhận hàng. |
| **Chọn quà** | Nhập ngân sách và số món, xem bộ gợi ý, đổi thành phần, chọn cách gói và thêm bộ vào giỏ. |
| **Đặt làm** | Xem hướng dẫn và liên hệ cửa hàng qua Zalo. Luồng gửi yêu cầu trực tuyến phụ thuộc cấu hình của cửa hàng. |
| **Lenly Studio** | Xử lý đơn và hoàn tiền, quản lý sản phẩm, biến thể, tồn kho, voucher và quyền nhân viên. Dashboard tổng hợp doanh thu, giá vốn và chi phí. |

Máy chủ tính lại tiền và kiểm tra tồn trước khi lưu đơn. Đơn còn hiệu lực giữ hàng, tồn vật lý giảm khi xuất giao, doanh thu được ghi nhận khi đơn hoàn thành. Trạng thái thanh toán được lưu riêng với trạng thái giao hàng.

## Chạy trên máy cá nhân

Cần **Node.js ≥ 22.13**, npm và PostgreSQL đang chạy. Nhóm dùng PostgreSQL 18 cho môi trường thực hành.

1. Tạo database PostgreSQL local trống, ví dụ `crochet_dev`.
2. Sao chép `backend/.env.example` thành `backend/.env` nếu chưa có file. Điền `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` và `PGPASSWORD` theo PostgreSQL của bạn. Đặt `M3_ADMIN_NAME` và mật khẩu `M3_ADMIN_PASSWORD` dài từ 12 đến 256 ký tự. Giữ `M4_PAYMENT_MODE=demo` để thử thanh toán local.
3. Từ thư mục gốc repo, chạy:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run check
npm start
```

Mở cửa hàng tại `http://127.0.0.1:3000/` và Lenly Studio tại `http://127.0.0.1:3000/admin.html`. Lần sau chỉ cần bật PostgreSQL và chạy `npm start`.

| Muốn làm gì | Lệnh hoặc địa chỉ |
|---|---|
| Chạy với chế độ theo dõi mã | `npm run dev` |
| Kiểm tra web và kết nối database | `GET /health` và `GET /health/db` trên server local |
| Nạp dữ liệu trình bày | `npm run db:demo` trên **database thử**. Lệnh ghi vào database đang cấu hình. |
| Kiểm tra migration đã áp dụng | `npm run db:status` |

Giữ `backend/.env`, mật khẩu và khóa dịch vụ ngoài Git. Bản demo trực tuyến chạy ứng dụng trên **Render**, dùng **Neon** cho PostgreSQL. Thanh toán Sandbox và dữ liệu mẫu dùng để kiểm thử.

## Kiến trúc

Giao diện dùng HTML, CSS và JavaScript. Node.js và Express phục vụ giao diện cùng API. PostgreSQL lưu sản phẩm, tài khoản, đơn và giao dịch. Backend truy cập PostgreSQL qua `pg`.

```text
frontend/   Giao diện cửa hàng, checkout và Lenly Studio
backend/    Máy chủ Express, nghiệp vụ và kiểm thử tích hợp
database/   Migration SQL, dữ liệu nền và dữ liệu trình bày
scripts/    Kiểm tra môi trường và công cụ vận hành local
docs/       Đặc tả, kiến trúc, sơ đồ và minh chứng
```

| Luồng | Điểm bắt đầu trong mã nguồn |
|---|---|
| Product | `frontend/js/pages/products-page.js` → `GET /api/products` → `backend/src/repositories/product.repository.js` |
| Cart | `frontend/js/pages/cart-page.js` → `frontend/js/services/cart.js` → `frontend/js/utils/storage.js` |
| Checkout | `frontend/js/pages/order-flow.js` → `backend/src/controllers/order.controller.js` → `backend/src/services/orders.js` và `backend/src/services/pricing.js` |
| Lenly Studio | `frontend/pages/admin.html` → `frontend/js/admin/` → `backend/src/services/admin.js` |

## Kiểm thử

Chạy `npm test` với PostgreSQL local và tài khoản có quyền `CREATEDB`. Bộ kiểm thử tự tạo và dọn database thử. Dùng một môi trường local riêng với dữ liệu có thể tạo lại.

Đợt kiểm thử local ngày **15/12/2026** ghi nhận **34/34 ca đạt**, bao gồm sản phẩm, giỏ hàng, đặt đơn, tồn kho và phân quyền. Kết quả này thuộc đợt kiểm thử đã ghi nhận, với thanh toán và các dịch vụ ngoài được kiểm tra theo phạm vi riêng của từng ca.

## Nhóm thực hiện

**Nhóm 07 · Học phần Phát triển ứng dụng thương mại điện tử**

Mỗi mã commit bên dưới minh họa một phần đóng góp đã ghi trong báo cáo.

| Thành viên | Phần phụ trách | Minh chứng |
|---|---|---|
| Nguyễn Quang Đức | Trưởng nhóm, điều phối nghiệp vụ, bộ quà và tổng hợp báo cáo. | `0b6978b` · Quản lý bộ quà mẫu |
| Đặng Đình Quyến | UI/UX khách hàng, trang chủ, danh mục, bộ lọc và chi tiết sản phẩm. | `d7a46c3` · CSS và bàn giao giao diện |
| Trần Quốc Bảo | Giỏ hàng, checkout, phí vận chuyển, voucher và đơn mua sẵn. | `9455eb7` · Giao diện và thao tác giỏ hàng |
| Nguyễn Anh Tuấn | Luồng đặt theo mẫu, báo giá và trang liên hệ. | `286bd7f` · Trang đặt làm và giới thiệu |
| Đỗ Trọng Khanh | Tài khoản, phân quyền và thanh toán thử. | `cf6f681` · Kết nối PostgreSQL và máy chủ |
| Nguyễn Thanh Nam | Schema, dữ liệu mẫu, biến thể, API sản phẩm và tích hợp. | `0ca1d54` · Nhận diện Admin và ảnh mua kèm |
| Nguyễn Đình Châu | Quản trị, voucher, Dashboard, kiểm thử và tổng hợp nhật ký AI. | `5fdc91f` · Kiểm tra danh mục qua API |

**Sử dụng AI:** Gemini hỗ trợ phân tích yêu cầu, ChatGPT hỗ trợ phản biện và tạo ảnh minh họa, Codex hỗ trợ triển khai và kiểm thử. Thành viên phụ trách đối chiếu đầu ra với yêu cầu, mã nguồn và kết quả thử. [Nhật ký AI và minh chứng](AI_USAGE_LOG.md)
