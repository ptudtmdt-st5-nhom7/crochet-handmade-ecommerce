# Lenly Crochet - Cửa hàng đồ len online

### Môn Phát triển ứng dụng thương mại điện tử · Nhóm 7

Lenly bán đồ len làm sẵn và bộ nguyên liệu để tự móc. Khách có thể phối quà theo ngân sách hoặc đặt móc theo yêu cầu qua Zalo. Cửa hàng quản lý đơn, kho và doanh thu trên **Lenly Studio**.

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

| Cấu hình mẫu trong `backend/.env` | Ghi chú |
| --- | --- |
| <code>PGHOST=127.0.0.1</code><br><code>PGPORT=5432</code><br><code>PGUSER=postgres</code> | Địa chỉ, cổng và tài khoản PostgreSQL local. Trong pgAdmin, xem **Servers → bấm phải máy chủ → Properties → Connection**. |
| <code>PGDATABASE=crochet_dev</code><br><code>PGPASSWORD=&lt;mat-khau-postgresql&gt;</code> | Dùng tên database vừa tạo trong pgAdmin và mật khẩu của tài khoản PostgreSQL. |
| <code>M3_ADMIN_NAME=admin</code><br><code>M3_ADMIN_PASSWORD=&lt;mat-khau-quan-tri&gt;</code> | Tự đặt tên và mật khẩu đăng nhập Lenly Studio. Mật khẩu dài 12–256 ký tự. |
| <code>M4_PAYMENT_MODE=demo</code> | Giữ `demo` khi thực hành local. |
| <code>M3_SMTP_HOST=smtp.gmail.com</code><br><code>M3_SMTP_PORT=587</code><br><code>M3_SMTP_SECURE=0</code><br><code>M3_SMTP_USER=&lt;gmail-gui-thu&gt;</code><br><code>M3_SMTP_PASSWORD=&lt;mat-khau-ung-dung&gt;</code><br><code>M3_SMTP_FROM=&lt;gmail-gui-thu&gt;</code> | **Tùy chọn · Email xác nhận đơn.** Dùng cùng Gmail cho `USER` và `FROM`. Dùng mật khẩu ứng dụng của Gmail đó. Sau khi đặt COD bằng tài khoản khách, kiểm tra hộp thư để tìm email có mã đơn. |
| <code>LENLY_OTP_GMAIL=&lt;gmail-gui-otp&gt;</code><br><code>LENLY_OTP_APP_PASSWORD=&lt;mat-khau-ung-dung&gt;</code> | **Tùy chọn · OTP quên mật khẩu.** Dùng Gmail gửi mã và mật khẩu ứng dụng của Gmail đó. Vào **Quên mật khẩu**, nhập email của khách đã đăng ký rồi kiểm tra hộp thư của khách. |

Giữ `backend/.env` trên máy. Với PostgreSQL local, để trống hoặc gỡ `DATABASE_URL` khỏi file và Terminal. Có thể để trống các biến gửi thư nếu chỉ demo COD. Nếu sửa cấu hình khi server đang chạy, dừng server rồi chạy lại `npm start`.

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

- **`npm ci`** cài thư viện theo `package-lock.json`. Chạy lần đầu sau khi tải dự án.
- **`npm run db:migrate`** tạo hoặc cập nhật các bảng trong PostgreSQL.
- **`npm run db:seed`** nạp dữ liệu khởi tạo. **`npm run db:demo`** nạp thêm sản phẩm và dữ liệu trình diễn vào database thử.
- **`npm run check`** kiểm tra môi trường và cấu hình trước khi bật web.
- **`npm start`** bật máy chủ. Giữ Terminal mở rồi vào [cửa hàng local](http://127.0.0.1:3000/) hoặc địa chỉ được in trong Terminal.

> **VNPay Sandbox** được nhóm trình diễn trên [bản triển khai Render](https://lenly-crochet-nhom7.onrender.com/). Kịch bản local bên dưới dùng COD.

### 4. Chạy thử một đơn COD

1. Vào [cửa hàng local](http://127.0.0.1:3000/), đăng ký tài khoản thử, đặt một đơn COD và lưu mã đơn.
2. Vào [Lenly Studio local](http://127.0.0.1:3000/admin.html) bằng tài khoản quản trị đặt ở bước 2. Tìm đơn theo mã và cập nhật đến khi hoàn thành.
3. Kiểm tra trạng thái đơn trong lịch sử mua hàng và doanh thu trên Dashboard.

Lần sau, bật PostgreSQL và chạy `npm start` tại thư mục gốc dự án. Nếu đổi `PORT`, mở cửa hàng và Lenly Studio bằng cổng mới.

## Kiến trúc và dữ liệu

### Công nghệ sử dụng

| Thành phần | Công nghệ | Vai trò trong Lenly |
| --- | --- | --- |
| Giao diện | HTML, CSS, JavaScript thuần | Hiển thị cửa hàng và Lenly Studio, xử lý tương tác và gọi API. |
| Máy chủ | Node.js, Express | Cung cấp API và xử lý các nghiệp vụ như báo giá, đặt hàng, tồn kho và phân quyền. |
| Cơ sở dữ liệu | PostgreSQL, thư viện `pg` | Lưu sản phẩm, biến thể, tài khoản và đơn hàng. Backend dùng `pg` để truy vấn. |
| Gửi email | Nodemailer, Gmail SMTP | Gửi email xác nhận đơn và mã OTP đặt lại mật khẩu. |
| Thanh toán thử | VNPay Sandbox | Trình diễn thanh toán trực tuyến trên Render. Kịch bản local dùng COD. |
| Triển khai | Render, Neon | Render chạy ứng dụng Express. Neon lưu cơ sở dữ liệu PostgreSQL của bản triển khai. |

### Băm mật khẩu tài khoản

Backend dùng `scrypt` từ `node:crypto` để băm mật khẩu với salt ngẫu nhiên và lưu giá trị `salt:hash` trong cột `shop_accounts.password_hash` của PostgreSQL. Khi đăng nhập, backend dùng lại salt đã lưu để băm mật khẩu vừa nhập và đối chiếu bằng `timingSafeEqual`. Xem [mã xử lý tài khoản](backend/src/services/accounts.js).

### Cấu trúc thư mục

```text
crochet-handmade-ecommerce/
├── frontend/                         # Giao diện cửa hàng và Lenly Studio
│   ├── index.html                    # Trang chủ
│   ├── pages/                        # Các trang HTML của website
│   │   ├── products.html             # Danh mục sản phẩm
│   │   ├── product-detail.html       # Chi tiết sản phẩm
│   │   ├── gift-builder.html         # Chọn quà theo ngân sách
│   │   ├── cart.html                 # Giỏ hàng
│   │   ├── checkout.html             # Đặt hàng
│   │   └── admin.html                # Lenly Studio
│   ├── css/                          # Bố cục, màu sắc và kiểu chữ
│   └── js/
│       ├── pages/                    # Xử lý theo từng trang
│       │   ├── products-page.js      # Danh mục và bộ lọc
│       │   ├── product-detail.js     # Trang chi tiết sản phẩm
│       │   ├── cart-page.js          # Giao diện giỏ hàng
│       │   └── order-flow.js         # Thao tác đặt hàng
│       ├── services/                 # Xử lý giỏ hàng và lấy dữ liệu danh mục
│       ├── components/               # Thành phần giao diện dùng chung
│       └── utils/                    # Hàm tiện ích và lưu trữ trên trình duyệt
├── backend/                          # Máy chủ Express
│   ├── .env.example                  # Mẫu cấu hình môi trường
│   ├── src/
│   │   ├── controllers/              # Tiếp nhận và phản hồi yêu cầu API
│   │   │   └── order.controller.js   # API báo giá và đặt hàng
│   │   ├── services/                 # Quy tắc nghiệp vụ phía máy chủ
│   │   │   ├── pricing.js            # Tính giá, ưu đãi và phí giao
│   │   │   └── orders.js             # Xử lý đơn hàng
│   │   └── repositories/             # Truy cập dữ liệu PostgreSQL
│   │       └── product.repository.js # Truy vấn dữ liệu sản phẩm
│   └── tests/                        # Kiểm thử tự động
├── database/                         # Migration và dữ liệu khởi tạo
├── scripts/                          # Công cụ hỗ trợ cài đặt và chạy dự án
├── docs/
│   ├── project/                      # Yêu cầu và kế hoạch dự án
│   ├── architecture/                 # Use Case, Activity, Sequence và ERD
│   ├── testing/                      # Ca kiểm thử và kết quả
│   └── evidence/                     # Ảnh và dữ liệu minh chứng
├── AI_USAGE_LOG.md                   # Nhật ký sử dụng AI
├── HUONG-DAN-CHAY.txt                # Hướng dẫn chạy dự án
├── package.json                      # Lệnh chạy tại thư mục gốc
└── README.md                         # Giới thiệu và chỉ mục tài liệu
```

### Một yêu cầu đi qua hệ thống

Ví dụ **khách mở trang Sản phẩm**. Sơ đồ đọc từ trên xuống, theo thứ tự gửi yêu cầu và trả kết quả.

```mermaid
sequenceDiagram
    participant KH as Khách hàng
    participant UI as Trình duyệt
    participant API as Express API
    participant REPO as Product Repository
    participant DB as PostgreSQL
    KH->>UI: Mở trang Sản phẩm
    UI->>API: GET /api/products
    API->>REPO: Yêu cầu dữ liệu danh mục
    REPO->>DB: Truy vấn sản phẩm và biến thể
    DB-->>REPO: Trả các dòng dữ liệu
    REPO-->>API: Trả dữ liệu danh mục
    API-->>UI: Trả JSON
    UI-->>KH: Hiển thị thẻ sản phẩm
```

| Bước | Mã nguồn để mở |
|---|---|
| Tải và dựng danh mục | [`products-page.js`](frontend/js/pages/products-page.js) |
| Nạp dữ liệu danh mục ở trình duyệt | [`purchase-catalog.js`](frontend/js/services/purchase-catalog.js) |
| Đọc dữ liệu sản phẩm từ PostgreSQL | [`product.repository.js`](backend/src/repositories/product.repository.js) |

Khi trình diễn, mở **Sản phẩm → F12 → Network → Fetch/XHR** rồi tải lại trang. Chọn request danh mục, mở **Response** và đối chiếu một mã sản phẩm trong JSON với thẻ trên giao diện.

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

## Tài liệu chi tiết

| Yêu cầu và nghiệp vụ | Thiết kế hệ thống | Kiểm thử |
| --- | --- | --- |
| [Yêu cầu chức năng và phạm vi](docs/project/REQUIREMENTS.md) | [Tra cứu sơ đồ theo nghiệp vụ](#tra-cứu-sơ-đồ-theo-nghiệp-vụ) | [Ca kiểm thử](docs/testing/test-cases.md) |
| [Luồng nghiệp vụ chi tiết](docs/architecture/business-workflow.md) | [Sơ đồ dữ liệu ERD](docs/architecture/ERD.md) | [Kết quả kiểm thử](docs/testing/test-results.md) |

### Tra cứu sơ đồ theo nghiệp vụ

| Nghiệp vụ | Use Case (UC) | Sơ đồ hoạt động (AD) | Sơ đồ tuần tự (SD) |
| --- | --- | --- | --- |
| Đăng ký tài khoản | [UC01](docs/architecture/UseCase.md#uc01) | [AD01](docs/architecture/Activity.md#ad01) | [SD03](docs/architecture/Sequence.md#sd3) |
| Đăng nhập | [UC02](docs/architecture/UseCase.md#uc02) | [AD02](docs/architecture/Activity.md#ad02) | [SD03](docs/architecture/Sequence.md#sd3) |
| Tùy chỉnh bộ quà | [UC09](docs/architecture/UseCase.md#uc09) | [AD06](docs/architecture/Activity.md#ad06) | [SD20](docs/architecture/Sequence.md#sd20) |
| Đặt đơn COD | [UC11](docs/architecture/UseCase.md#uc11) | [AD04](docs/architecture/Activity.md#ad04) | [SD01](docs/architecture/Sequence.md#sd1) |
| Thanh toán VNPay Sandbox | [UC14](docs/architecture/UseCase.md#uc14) | [AD05](docs/architecture/Activity.md#ad05) | [SD05](docs/architecture/Sequence.md#sd5) |
| Đánh giá sản phẩm sau khi nhận | [UC17](docs/architecture/UseCase.md#uc17) | [AD10](docs/architecture/Activity.md#ad10) | [SD07](docs/architecture/Sequence.md#sd7) |
| Gửi yêu cầu đặt làm trực tuyến | [UC23](docs/architecture/UseCase.md#uc23) | [AD07](docs/architecture/Activity.md#ad07) | [SD06](docs/architecture/Sequence.md#sd6) |

[Xem bảng đối chiếu đầy đủ theo mã UC](docs/architecture/Doi_chieu.md#theo-mục-tiêu-của-người-dùng).
