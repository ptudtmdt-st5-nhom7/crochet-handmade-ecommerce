# Lenly Crochet

### Môn Phát triển ứng dụng thương mại điện tử · Nhóm 7

## Cửa hàng đồ len online, phối quà theo ngân sách và nhận đặt làm

Lenly bán thành phẩm móc len và bộ nguyên liệu theo mẫu để khách tự làm với chi phí thấp hơn. Khách có thể phối bộ quà theo ngân sách hoặc đặt móc theo yêu cầu qua Zalo. Cửa hàng dùng **Lenly Studio** để xử lý đơn, quản lý kho và ưu đãi, theo dõi doanh thu.

[Xem cửa hàng](https://lenly-crochet-nhom7.onrender.com/) · [Lenly Studio](https://lenly-crochet-nhom7.onrender.com/admin.html) · [Chạy dự án trên máy](#chạy-dự-án-trên-máy)

## Chọn quà theo ngân sách

Nhập ngân sách và số món để xem các bộ quà gợi ý. Khách có thể đổi món, chọn hộp, nơ và thiệp rồi xem tổng tiền trước khi thêm vào giỏ.

<p align="center">
  <img src="docs/images/readme-bo-qua.png" width="730" alt="Ba bộ quà gợi ý và số tiền còn lại trong ngân sách">
</p>

## Chức năng và luồng nghiệp vụ

| Công việc | Khách hàng trên website | Nhân viên cửa hàng trên Lenly Studio |
| --- | --- | --- |
| **Chọn sản phẩm** | Tìm, lọc và chọn màu hoặc kích cỡ tùy sản phẩm. Với mẫu có bộ nguyên liệu, chọn mua thành phẩm hoặc nguyên liệu để tự móc. | Sắp xếp danh mục, cập nhật giá và tồn kho theo từng màu, kích cỡ hoặc quy cách. |
| **Chọn quà và đặt làm** | Phối quà theo ngân sách hoặc liên hệ qua Zalo để trao đổi mẫu đặt làm. | Cập nhật các món dùng để phối quà. Ghi lại yêu cầu đặt làm, báo giá và theo dõi tiến độ. |
| **Đặt hàng** | Sửa giỏ, nhập mã giảm giá, chọn địa chỉ và đặt COD hoặc VNPay Sandbox. | Cài mã giảm giá, khuyến mãi và phí giao. Xem đơn mới và tình trạng thanh toán. |
| **Giao hàng, hủy và hoàn tiền** | Theo dõi đơn và hủy khi đủ điều kiện. | Xác nhận đơn, cập nhật trạng thái giao hàng và xử lý hủy hoặc hoàn tiền. |
| **Đánh giá sau mua** | Gửi đánh giá từ lịch sử đơn khi đủ điều kiện. | Xem số sao, phản hồi hoặc ẩn đánh giá khi cần. |
| **Tài khoản và quyền truy cập** | Quản lý hồ sơ, địa chỉ và khôi phục mật khẩu. | Quản lý tài khoản khách và gán vai trò cho nhân viên. |

**Dashboard của Lenly Studio** tổng hợp doanh thu từ đơn hoàn thành, giá vốn và chi phí vận hành.

## Chạy dự án trên máy

### 1. Tải dự án và kiểm tra môi trường

Cài Git, Node.js từ **22.13** trở lên kèm npm, PostgreSQL và VS Code. Nhóm sử dụng PostgreSQL 18 và pgAdmin để quản lý database. Bật dịch vụ PostgreSQL trước khi khởi tạo dữ liệu.

Mở **Terminal** ở thư mục bạn muốn lưu dự án và chạy lần lượt:

```sh
git clone https://github.com/ptudtmdt-st5-nhom7/crochet-handmade-ecommerce.git
cd crochet-handmade-ecommerce
node -v
npm -v
```

Nếu đã tải mã nguồn, dùng `cd "đường-dẫn-đến/crochet-handmade-ecommerce"` với đường dẫn trên máy. Chạy các lệnh tiếp theo từ thư mục chứa `package.json`, `backend/` và `frontend/`. Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` thay cho `npm`.

### 2. Tạo database và cấu hình kết nối

1. Trong pgAdmin, kết nối đến PostgreSQL local và chọn **Databases → Create → Database**. Đặt tên tùy ý, ví dụ `crochet_dev`.
2. Mở dự án trong VS Code. Trong Explorer, tạo file `backend/.env` nếu chưa có, rồi sao chép toàn bộ nội dung từ `backend/.env.example` vào file mới.
3. Điền và lưu cấu hình sau trong `backend/.env`.

| Biến | Giá trị |
| --- | --- |
| `PGHOST`, `PGPORT` | Địa chỉ và cổng PostgreSQL local, ví dụ `127.0.0.1` và `5432`. |
| `PGDATABASE` | Tên database vừa tạo trong pgAdmin. |
| `PGUSER`, `PGPASSWORD` | Tài khoản và mật khẩu PostgreSQL trên máy. |
| `M3_ADMIN_NAME`, `M3_ADMIN_PASSWORD` | Tự đặt tên và mật khẩu đăng nhập Lenly Studio. Mật khẩu dài 12–256 ký tự. |
| `M4_PAYMENT_MODE` | Giữ `demo` để thực hành trên máy. |

Giữ file `backend/.env` ở máy cá nhân. Cấu hình local dùng các biến `PG*` ở trên và cần để trống hoặc gỡ `DATABASE_URL` khỏi file và Terminal.

### 3. Cài thư viện, nạp dữ liệu và bật máy chủ

Chạy từng lệnh trong **Terminal tại thư mục gốc dự án**:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run db:demo
npm run check
npm start
```

`db:migrate` tạo bảng. `db:seed` nạp dữ liệu khởi tạo. `db:demo` nạp sản phẩm và dữ liệu mẫu cho kịch bản bên dưới, vì vậy hãy chạy lệnh này trên database thử. Khi máy chủ đã bật, giữ Terminal mở.

> **VNPay Sandbox** được nhóm trình diễn trên [bản triển khai Render](https://lenly-crochet-nhom7.onrender.com/). Kịch bản local bên dưới dùng COD.

### 4. Chạy thử một đơn COD

1. Mở [cửa hàng local](http://127.0.0.1:3000/) và đăng ký tài khoản thử. Vào **Chọn quà**, nhập ngân sách và đổi thử một món để xem tổng tiền cập nhật.
2. Thêm bộ quà vào giỏ, đặt đơn COD rồi lưu mã đơn.
3. Mở [Lenly Studio local](http://127.0.0.1:3000/admin.html). Đăng nhập bằng `M3_ADMIN_NAME` và `M3_ADMIN_PASSWORD` do bạn đặt ở bước 2. Tìm đơn theo mã và cập nhật đến trạng thái hoàn thành.
4. Kiểm tra trạng thái và nút đánh giá trong lịch sử đơn. Mở Dashboard để đối chiếu doanh thu đơn hoàn thành.

Lần sau, bật PostgreSQL và chạy `npm start` tại thư mục gốc dự án. Nếu đổi `PORT`, mở cửa hàng và Lenly Studio bằng cổng mới.

## Kiến trúc và dữ liệu

**HTML, CSS, JavaScript → Node.js và Express → PostgreSQL.** Bản triển khai dùng Render để chạy ứng dụng và Neon để lưu dữ liệu PostgreSQL.

| Thư mục | Nội dung |
| --- | --- |
| `frontend/` | Giao diện cửa hàng và Lenly Studio |
| `backend/` | API, nghiệp vụ, truy cập dữ liệu và kiểm thử tự động |
| `database/` | Migration và dữ liệu khởi tạo |
| `scripts/` | Công cụ kiểm tra môi trường và trình diễn |
| `docs/` | Yêu cầu, sơ đồ, kết quả kiểm thử và hồ sơ nhóm |

## Kiểm thử

Ngày 15/12/2026, nhóm ghi nhận **34/34 ca tự động đạt**. Nhóm cũng kiểm tra giao diện và danh mục trên Render, đối chiếu trạng thái thanh toán VNPay Sandbox và kiểm tra phân quyền. Chạy lại bằng `npm test` từ thư mục gốc với PostgreSQL local và tài khoản có quyền `CREATEDB`. Bộ kiểm thử tạo và dọn database thử riêng.

## Thành viên và đóng góp

| Thành viên | Phần phụ trách | Commit minh chứng |
| --- | --- | --- |
| Nguyễn Quang Đức | Trưởng nhóm, điều phối nghiệp vụ, bộ quà và tổng hợp báo cáo | `0b6978b` |
| Đặng Đình Quyến | UI/UX, trang chủ, danh mục, bộ lọc và chi tiết sản phẩm | `d7a46c3` |
| Trần Quốc Bảo | Giỏ hàng, checkout, phí giao, voucher và đơn mua sẵn | `9455eb7` |
| Nguyễn Anh Tuấn | Đặt theo mẫu, báo giá và trang liên hệ | `286bd7f` |
| Đỗ Trọng Khanh | Tài khoản, phân quyền và thanh toán thử | `cf6f681` |
| Nguyễn Thanh Nam | Schema, dữ liệu mẫu, tùy chọn sản phẩm, API và tích hợp | `0ca1d54` |
| Nguyễn Đình Châu | Lenly Studio, voucher, thống kê, kiểm thử và tổng hợp AI | `5fdc91f` |

### Sử dụng AI

Gemini hỗ trợ phân tích yêu cầu, ChatGPT hỗ trợ phản biện và tạo nội dung minh họa, Codex hỗ trợ triển khai và kiểm thử. Nhóm đối chiếu đầu ra với hiện trạng và ghi quyết định trong [nhật ký AI](AI_USAGE_LOG.md).

## Hồ sơ bàn giao

Báo cáo, ảnh minh chứng, bộ sơ đồ và hướng dẫn vận hành nằm trong [hồ sơ nộp trên Drive](https://drive.google.com/drive/folders/1O4hHNKB57bf3d_5XRH3pwYJPYkZvbMpm).

## Tài liệu chi tiết

| Yêu cầu và nghiệp vụ | Thiết kế hệ thống | Kiểm thử |
| --- | --- | --- |
| [Yêu cầu chức năng và phạm vi](docs/project/REQUIREMENTS.md) | [Tra cứu sơ đồ theo nghiệp vụ](#tra-cứu-sơ-đồ-theo-nghiệp-vụ) | [Ca kiểm thử](docs/testing/test-cases.md) |
| [Luồng nghiệp vụ chi tiết](docs/architecture/business-workflow.md) | [Sơ đồ dữ liệu ERD](docs/architecture/ERD.md) | [Kết quả kiểm thử](docs/testing/test-results.md) |

### Tra cứu sơ đồ theo nghiệp vụ

Đọc từ trái sang phải. UC mô tả mục tiêu của người dùng, AD mô tả các bước xử lý và SD mô tả cách các thành phần trao đổi.

| Nghiệp vụ | UC · Use Case | AD · Sơ đồ hoạt động | SD · Sơ đồ tuần tự |
| --- | --- | --- | --- |
| Đăng ký tài khoản | [UC01](docs/architecture/UseCase.md#uc01) | [AD01](docs/architecture/Activity.md#ad01) | [SD03](docs/architecture/Sequence.md#sd3) |
| Đăng nhập | [UC02](docs/architecture/UseCase.md#uc02) | [AD02](docs/architecture/Activity.md#ad02) | [SD03](docs/architecture/Sequence.md#sd3) |
| Tùy chỉnh bộ quà | [UC09](docs/architecture/UseCase.md#uc09) | [AD06](docs/architecture/Activity.md#ad06) | [SD20](docs/architecture/Sequence.md#sd20) |
| Đặt đơn COD | [UC11](docs/architecture/UseCase.md#uc11) | [AD04](docs/architecture/Activity.md#ad04) | [SD01](docs/architecture/Sequence.md#sd1) |
| Thanh toán VNPay Sandbox | [UC14](docs/architecture/UseCase.md#uc14) | [AD05](docs/architecture/Activity.md#ad05) | [SD05](docs/architecture/Sequence.md#sd5) |
| Đánh giá sản phẩm sau khi nhận | [UC17](docs/architecture/UseCase.md#uc17) | [AD10](docs/architecture/Activity.md#ad10) | [SD07](docs/architecture/Sequence.md#sd7) |
| Gửi yêu cầu đặt làm trực tuyến | [UC23](docs/architecture/UseCase.md#uc23) | [AD07](docs/architecture/Activity.md#ad07) | [SD06](docs/architecture/Sequence.md#sd6) |

[Xem bảng đối chiếu đầy đủ theo mã UC](docs/architecture/Doi_chieu.md#theo-mục-tiêu-của-người-dùng).
