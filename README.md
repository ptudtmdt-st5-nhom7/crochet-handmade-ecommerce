# Lenly Crochet | Đồ án thương mại điện tử Nhóm 7

**Học phần:** Phát triển ứng dụng thương mại điện tử

**Đề tài:** Website kinh doanh sản phẩm móc len handmade, hỗ trợ phối quà theo ngân sách và liên hệ đặt làm theo mẫu.

Lenly Crochet giúp khách mua đồ len, vật tư hoặc bộ nguyên liệu, tự phối quà và theo dõi đơn. Cửa hàng dùng Lenly Studio để quản lý hàng hóa, tồn kho, đơn hàng, ưu đãi và kết quả kinh doanh.

[Mở cửa hàng trên Render](https://lenly-crochet-nhom7.onrender.com/) · [Mở Lenly Studio](https://lenly-crochet-nhom7.onrender.com/admin.html)

## Những gì bản bàn giao làm được

| Người dùng | Nghiệp vụ | Cách kiểm tra |
|---|---|---|
| Khách chưa đăng nhập | Xem, tìm và lọc sản phẩm. Chọn biến thể, xem tồn và chuẩn bị giỏ. | Thêm một biến thể, mở giỏ và thử vào checkout. Hệ thống yêu cầu đăng nhập trước khi đặt đơn. |
| Khách đã đăng nhập | Đặt đơn COD hoặc thanh toán thử. Lưu địa chỉ, theo dõi đơn, hủy khi đủ điều kiện và đánh giá sau khi nhận. | Tạo đơn COD rồi kiểm tra mã đơn và trạng thái trong lịch sử mua hàng. |
| Người chọn quà | Nhập ngân sách và số món, nhận gợi ý, đổi món, chọn hộp, nơ, thiệp và thêm bộ vào giỏ. | Thay số bộ hoặc cách gói rồi đối chiếu tổng tiền và tồn kho. |
| Người muốn đặt làm | Xem hướng dẫn và liên hệ qua Zalo. Luồng gửi yêu cầu trực tuyến phụ thuộc cấu hình cửa hàng. | Kiểm tra trang Đặt làm và nút liên hệ. Việc mở Zalo chỉ bắt đầu trao đổi. |
| Nhân viên và quản trị viên | Xử lý đơn, hàng hóa, biến thể, tồn kho, voucher, hoàn tiền, tài khoản và báo cáo theo quyền. | Dùng đúng vai trò, mở cùng mã đơn và đối chiếu trạng thái với phía khách. |

**Quy tắc nghiệp vụ cần giải thích khi bảo vệ**

- **Đặt đơn:** Máy chủ tính lại giá, khuyến mãi, phí giao và tồn. Gửi lại cùng khóa và cùng nội dung trả lại đơn đã tạo.
- **Tồn kho:** Đơn còn hiệu lực giữ hàng. Khi xuất giao, tồn vật lý giảm và phần đang giữ của đơn được giải phóng.
- **Thanh toán:** Trạng thái đơn và trạng thái thanh toán được theo dõi riêng. Local mặc định dùng mô phỏng. VNPay Sandbox cần cấu hình cửa hàng và chỉ dùng giao dịch thử.
- **Báo cáo:** Doanh thu được ghi nhận khi đơn hoàn thành. Giá vốn tạm tính có thể lấy theo định mức khi đủ dữ liệu. Kết quả trình bày với dữ liệu mẫu phục vụ minh họa.

## Thành viên và phân công

Bảng ghi trách nhiệm chính và đầu ra theo kế hoạch nhóm. Mỗi thành viên tự chạy, kiểm tra và giải thích phần mình. Vai trò dưới đây là vai trò trong đồ án.

| Thành viên | Vai trò chính | Công việc phụ trách | Đầu ra và phần trình bày |
|---|---|---|---|
| **Nguyễn Quang Đức** | Trưởng nhóm, nghiệp vụ và bộ quà | Chốt phạm vi, phân công, điều phối tiến độ và tích hợp. Phụ trách gợi ý theo ngân sách, tùy chỉnh và kết nối bộ quà với giỏ. | Kế hoạch, chức năng chọn quà, báo cáo tổng hợp và hồ sơ nộp. Trình bày tiêu chí gợi ý và cách kiểm ngân sách. |
| **Đặng Đình Quyến** | UI/UX và giao diện khách hàng | Phụ trách nhận diện, thành phần dùng chung, trang chủ, danh mục, tìm kiếm, bộ lọc và chi tiết sản phẩm. Phối hợp kết nối dữ liệu và xử lý trạng thái giao diện. | Giao diện thống nhất và kiểm tra responsive. Trình bày cách tổ chức trang và bộ lọc. |
| **Trần Quốc Bảo** | Giỏ hàng, checkout và đơn mua sẵn | Phụ trách thêm, sửa, xóa giỏ, địa chỉ giao nhận, phí vận chuyển, áp voucher, tạo đơn và lịch sử mua. Phối hợp xử lý đơn phía quản trị. | Luồng giỏ, báo giá và đơn COD. Trình bày cách tính tiền, kiểm tồn và xử lý trạng thái đơn. |
| **Nguyễn Anh Tuấn** | Đặt làm và báo giá | Phụ trách đề xuất yêu cầu, quy trình đặt theo mẫu, báo giá và theo dõi tiến độ. Phối hợp Khanh về tiền cọc. | Luồng đặt làm, kịch bản demo và tổng duyệt. Giải thích phạm vi của kênh Zalo và luồng trực tuyến có bật cấu hình. |
| **Đỗ Trọng Khanh** | Tài khoản, phân quyền và thanh toán | Phụ trách đăng ký, đăng nhập, hồ sơ, sổ địa chỉ, kiểm tra quyền phía máy chủ và tích hợp thanh toán thử. | Luồng xác thực, quyền và thanh toán. Trình bày các tình huống thành công, hủy, lỗi và thông báo lặp. |
| **Nguyễn Thanh Nam** | Dữ liệu, sản phẩm và tích hợp | Phụ trách schema, dữ liệu mẫu, danh mục, biến thể, giá, tồn và API sản phẩm. Hỗ trợ Git, ghép giao diện và triển khai. | Schema, seed, API và hướng dẫn chạy. Trình bày cách dữ liệu đi từ PostgreSQL tới trang sản phẩm. |
| **Nguyễn Đình Châu** | Quản trị, ưu đãi, thống kê và QA | Phụ trách khung Lenly Studio, voucher, khuyến mãi và Dashboard. Điều phối kiểm thử, theo dõi lỗi và tổng hợp nhật ký AI. | Giao diện quản trị, ca kiểm thử và hồ sơ AI. Trình bày cách kiểm tra số liệu đơn hàng và doanh thu. |

**Kiểm tra chéo:** Đức ↔ Tuấn, Quyến ↔ Nam, Bảo ↔ Khanh. Đức kiểm tra phần tổng hợp của Châu và trực tiếp nộp bài.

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

## Kịch bản bảo vệ và kiểm thử

1. **Mua hàng:** Tìm một sản phẩm, chọn biến thể, thêm giỏ, đăng nhập rồi tạo đơn COD. Đối chiếu phí giao, tổng tiền và mã đơn trong lịch sử.
2. **Chọn quà:** Đặt khoảng ngân sách, chọn một đề xuất, đổi món hoặc hộp quà và đối chiếu giá mới với giỏ.
3. **Quản trị:** Tìm cùng mã đơn từ bước 1, xem trạng thái và đối chiếu hàng đang giữ, tồn kho và số liệu khi đơn hoàn thành. Thực hiện chuyển trạng thái trên môi trường thử.
4. **Kiểm tra kỹ thuật:** `npm run check` kiểm tra cấu hình và dữ liệu local. `npm test` chạy các ca tự động bằng tài khoản PostgreSQL local có quyền `CREATEDB`. Bộ kiểm thử tự tạo và dọn database thử. Dùng kết nối local cho bước này.

Kết quả lưu ngày **15/12/2026** ghi nhận **34/34 ca tự động đạt** trên máy local với Node.js 26.13.1. Kết quả đó thuộc đợt kiểm thử đã ghi chép. Các luồng phụ thuộc dịch vụ ngoài như mở Zalo, gửi OTP thật và nhận thông báo VNPay cần kiểm tra riêng theo môi trường.

## Sử dụng AI trong đồ án

- **Phân tích yêu cầu:** Tuấn dùng Gemini ở T03 và ChatGPT phản biện ở T04. Bảo kiểm tra chéo. Nhóm chốt phạm vi, quy tắc giỏ quà, đặt làm, thanh toán và tiêu chí kiểm thử.
- **Thiết kế và triển khai:** ChatGPT hỗ trợ nội dung và tạo ảnh sản phẩm minh họa. Codex hỗ trợ chỉnh giao diện, ghép các mô-đun, rà soát mã và chuẩn bị ca kiểm thử.
- **Trách nhiệm:** Thành viên phụ trách đối chiếu với yêu cầu, chạy thử và ghi quyết định giữ, sửa hoặc bỏ. Châu tổng hợp nhật ký, Đức kiểm tra chéo. Hồ sơ chưa có xác nhận thì giữ trạng thái chờ nghiệm thu.

Chỉ mở [nhật ký AI chi tiết](AI_USAGE_LOG.md) khi cần đối chiếu prompt, người kiểm tra hoặc minh chứng theo từng đợt. Bộ sơ đồ và tài liệu kỹ thuật chi tiết nằm trong `docs/`.
