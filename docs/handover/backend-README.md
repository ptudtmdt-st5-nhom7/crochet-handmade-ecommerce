Bản lưu trước khi tách thư mục. Lệnh và đường dẫn dưới đây thuộc bản cũ.

# Backend Lenly Crochet

Để chạy bản M5 đầy đủ trong VS Code, xem [hướng dẫn bật PostgreSQL, chạy migration và seed và chạy Node.js](../../HUONG-DAN-CHAY.txt). Các bước cài đặt theo DA05, M3 và M4 bên dưới ghi lại quá trình phát triển trước đó.

## Phạm vi

DA01 của Nam tạo nền Express và kết nối PostgreSQL qua `pg`.
DA03 bổ sung schema và dữ liệu mẫu. DA05.1 của Khanh thêm API
danh sách và chi tiết. DA05.2 phục vụ giao diện cùng địa chỉ với API
và nối trang danh sách với dữ liệu PostgreSQL.

## Môi trường

- Node.js và npm. Bản DA05 đã chạy thử với Node.js 24.
- PostgreSQL 18. Database cục bộ đề xuất là `crochet_dev`.

## Cài đặt và cấu hình

Thực hiện từ thư mục gốc repository:

```bat
cd backend
npm ci
copy .env.example .env
```

Nếu đã có file .env, giữ cấu hình đang dùng, không ghi đè.

Trong pgAdmin, tạo database `crochet_dev` nếu chưa có. Trên database trống,
chạy lần lượt [001_schema.sql](../../backend/tests/fixtures/legacy/001_schema.sql) và [002_seed.sql](../../backend/tests/fixtures/legacy/002_seed.sql).
Nếu database đã có bảng và dữ liệu DA03, bỏ qua bước nạp lại.
Trên nhánh M3, chạy tiếp [003_guest_cod_orders.sql](../../backend/tests/fixtures/legacy/003_guest_cod_orders.sql)
và [004_demo_shipping.sql](../../backend/tests/fixtures/legacy/004_demo_shipping.sql). Script `003` bổ sung bảng
đơn mua lẻ, trạng thái và lưu vết. Script `004` nạp các vùng giao để thử phí COD.
Trên nhánh M4.2, chạy thêm [005_gift_checkout.sql](../../backend/tests/fixtures/legacy/005_gift_checkout.sql) một
lần sau `004`. Nâng cấp database M3 có sẵn chỉ cần chạy `005`.
Mở `.env` và điền thông tin PostgreSQL trên máy:

```env
PORT=3000
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=crochet_dev
PGUSER=postgres
PGPASSWORD="your_local_password"
```

Thay mật khẩu mẫu bằng mật khẩu PostgreSQL của người chạy.
Không commit .env hoặc thư mục node_modules.

Khi dùng Neon, đặt chuỗi kết nối có TLS vào biến `DATABASE_URL` trên Render.
Với database đã nạp đến file 019, chạy riêng [020_retire_legacy_gift_templates.sql](../../backend/tests/fixtures/legacy/020_retire_legacy_gift_templates.sql)
trên PostgreSQL đang dùng. Triển khai lại mã nguồn trên Render không tự chạy file SQL này.
Khi biến này trống, backend dùng các biến `PG*` như ví dụ cục bộ ở trên.

Đặt `M3_ADMIN_PASSWORD` trong `.env` để mở màn xác nhận đơn. Dùng mật khẩu riêng
ít nhất 12 ký tự. Có thể điền `M3_ADMIN_NAME` để ghi tên người xác nhận trong
lịch sử. Server mặc định chạy loopback. Khi triển khai sau reverse proxy HTTPS,
cấu hình `HOST` theo môi trường và bật `M3_SECURE_COOKIES=1`.
Chỉ đặt `TRUST_PROXY_HOPS` khi biết chính xác số proxy tin cậy đứng trước
Express, để giới hạn tra cứu nhận địa chỉ nguồn đúng.

Email xác nhận được lưu vào hàng đợi sau khi tạo đơn. Để gửi qua SMTP, cấu hình
`M3_SMTP_HOST`, `M3_SMTP_PORT`, `M3_SMTP_FROM` và thông tin xác thực nếu nhà cung
cấp yêu cầu. `M3_SMTP_SECURE=1` dùng cho kết nối TLS ngay khi mở, thường là cổng
465. Bản thử dùng SMTP loopback để kiểm thử mà không gửi ra ngoài.

## Chạy backend

Trong thư mục backend:

```bat
npm start
```

Lệnh phát triển, tự khởi động lại khi lưu thay đổi mã:

```bat
npm run dev
```

Chỉ chạy một lệnh tại một thời điểm.
Dừng máy chủ bằng Ctrl + C.

Trên Windows, nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd ci` và `npm.cmd start`.

## Kiểm tra

Giữ Terminal đang chạy và mở các URL sau trên trình duyệt.

### Kiểm tra Express

http://127.0.0.1:3000/health

Kết quả mong đợi:

```json
{"status":"ok","service":"crochet-backend"}
```

### Kiểm tra PostgreSQL

http://127.0.0.1:3000/health/db

Kết quả mong đợi: status là ok, database là crochet_dev,
kèm thời gian do PostgreSQL trả về.

Đường dẫn này thực hiện truy vấn:
SELECT current_database() AS database, NOW() AS time

Nếu truy vấn thất bại, phản hồi HTTP 503 với thông báo
không kết nối được PostgreSQL.

### Kiểm tra API và danh sách trên trình duyệt

- [API danh sách](http://127.0.0.1:3000/api/products) trả `{ "data": [...] }` với 8 sản phẩm sau khi nạp dữ liệu mẫu.
- [API chi tiết KC-001](http://127.0.0.1:3000/api/products/KC-001) trả một sản phẩm và các biến thể đang bán.
- [Trang danh sách](http://127.0.0.1:3000/products.html) gọi API cùng địa chỉ. Thử tìm theo tên hoặc mã, lọc danh mục và sắp xếp theo giá.
- Kết quả của bản kết nối được ghi ở [báo cáo DA05](../archive/handover/ban-giao-da05.md).

### Kiểm tra luồng COD M3

Mở [giỏ hàng](http://127.0.0.1:3000/cart.html) sau khi thêm hàng lẻ, hoặc nhấn
**Mua ngay** từ danh sách. Đăng nhập để tiếp tục đến checkout và chọn COD.
Kiểm tra đơn mới trong [Tài khoản](http://127.0.0.1:3000/account-m4.html)
và [Đơn hàng trong Admin](http://127.0.0.1:3000/admin-m4.html).
Quy tắc và giới hạn hiện tại nằm trong
[bảng tổng hợp quy tắc Lenly](../archive/architecture/bang-tong-hop-quy-tac-lenly.md).

### Kiểm tra checkout chung M4.2

- Mở [Chọn quà](http://127.0.0.1:3000/gift-builder.html), nhập 250.000–300.000 đ
  và chọn 3 sản phẩm mỗi bộ. Chỉnh bộ gợi ý, chọn phần gói rồi thêm vào giỏ.
- Thêm một sản phẩm mua lẻ. Từ giỏ, mở checkout để kiểm tra cả hàng lẻ và bộ quà,
  chọn tỉnh/thành, đặt COD, tra cứu và xác nhận trong Admin.
- API `GET /api/order-flow/gift-sets` trả mẫu, món có sẵn trong cấu hình và
  `allowedVariantIds`. Báo phí và đặt COD giữ `items` cho hàng lẻ và nhận thêm
  `gifts` với `giftSetId`, `setQuantity` và `items` theo biến thể. Đơn hỗn hợp trả
  `singleItems`, `giftSets` và `items` là tổng nhu cầu theo biến thể.
- Xem [các ca kiểm thử thủ công](../../README.md) để kiểm tra bản hiện tại.

### Chạy bản chức năng M4 trước khi thiết kế M5

Nạp thêm [006_m4_functions.sql](../../backend/tests/fixtures/legacy/006_m4_functions.sql) một lần sau 005.
Sau 006, nạp lần lượt [013_product_reviews.sql](../../database/migrations/005_product_reviews.sql),
[014_shipping_provinces.sql](../../database/seeds/required/002_shipping_provinces.sql) và
[015_account_phone.sql](../../database/migrations/006_account_phone.sql), rồi
[017_shipping_rates.sql](../../backend/tests/fixtures/legacy/017_shipping_rates.sql) để bật hai mức phí giao
và [018_admin_product_removal.sql](../../backend/tests/fixtures/legacy/018_admin_product_removal.sql) để hỗ trợ xóa sản phẩm trong Admin.
Quản lý Lenly lưu hai mức phí cho TP. Hồ Chí Minh và các tỉnh/thành khác.
Mở [bàn giao M4](../archive/handover/ban-giao-m4-chuc-nang.md) để thử ba luồng trên trình duyệt.

Với database M5 đã nạp đủ 19 file SQL, mở `/product-detail.html?id=TL-001` để thử
mua vật tư Thú len thỏ. [016_demo_product_promotions.sql](../../backend/tests/fixtures/legacy/016_demo_product_promotions.sql)
bổ sung khuyến mãi mẫu cho bốn thành phẩm.
Mở `/products.html` để chọn mẫu hoặc `/products.html?view=materials` để xem
len sợi, phụ liệu và dụng cụ. Mỗi mẫu có lựa chọn mua thành phẩm hoặc mua vật tư.
Ở danh mục vật tư, chọn màu và cuộn 10 g, 20 g, 50 g hoặc 100 g. Mỗi tổ hợp
màu và cỡ cuộn có mã biến thể và tồn mẫu riêng theo số cuộn. Len mua theo
mẫu dùng mã riêng của từng màu và đơn vị kho 5 g, với mức mua tối thiểu
10 g mỗi màu. Công thức vẫn ghi lượng cần dùng thực tế.

Danh mục local này cũng nạp hộp, nơ và thiệp cho `/gift-builder.html`.
Thử khoảng 250.000–300.000đ với 3 sản phẩm mỗi bộ, rồi bấm Đổi gợi ý.
Hộp kraft, nơ hồng và thiệp trơn thêm 25.000đ vào giá một bộ. Đơn hàng
giữ từng lựa chọn và giữ tồn theo số bộ đã đặt.
Nhóm `/products.html?view=materials&category=goi-qua` bán lẻ cùng các mã hộp,
nơ và thiệp. Tồn cần giữ là tổng số mua lẻ và số món có trong tất cả bộ quà.

- Bản hiện tại nhận yêu cầu đặt làm mới qua Zalo. Lịch sử đã lưu vẫn có thể
  mở trong Quản lý Lenly. `M4_CUSTOM_ORDERS_ONLINE=1` bật lại luồng cũ khi
  cần kiểm thử F12/F13 trên môi trường riêng.
- M4_PAYMENT_MODE=demo bật lựa chọn **Thanh toán thử nghiệm (mô phỏng local)**.
  Checkout ghi rõ VNPay Sandbox chưa kết nối. Không nhập thông tin thẻ.
- Khi dùng VNPay Sandbox, cấu hình M4_VNPAY_TMN_CODE, M4_VNPAY_HASH_SECRET
  và M4_PUBLIC_ORIGIN. Đăng ký IPN tại /api/order-flow/payments/vnpay/ipn.
  Khi cấu hình hợp lệ, checkout cho chọn **VNPay Sandbox** và mở cổng sau khi đặt đơn.
  Khi mở trang kết quả mà giao dịch còn chờ, máy chủ gọi QueryDr. Lenly kiểm chữ ký,
  mã Merchant, mã giao dịch và số tiền trước khi áp dụng cùng quy tắc ghi nhận với IPN.
  Chỉ IPN có chữ ký, mã Merchant, số tiền và kết quả hợp lệ mới được ghi nhận.
  Trang quay về đọc kết quả đã ghi nhận từ máy chủ và liên kết tới đơn
  trong Tài khoản. Khi IPN chưa đến, trang hiển thị đang chờ xác nhận.
- Kết quả hoàn ghi ở Admin sau khi nhân viên đối chiếu ở cổng thanh toán.
  Cấu hình SMTP để gửi các email chờ. Bản demo lưu hàng đợi.
- Dùng PostgreSQL demo riêng khi thử đặt đơn, quản trị tồn kho hoặc thanh toán mô phỏng.

## Kết quả tự kiểm tra DA01

- Khởi động bằng node server.js: đã chạy được.
- Khởi động bằng npm start: đã chạy được.
- GET /health: trả về status ok và service crochet-backend.
- GET /health/db: trả về status ok và database crochet_dev.
- Minh chứng được lưu tại ../docs/evidence/milestones/minh-chung-da01/.

Đã chạy thử npm run dev thành công; backend tự khởi động lại khi lưu thay đổi server.js.

## Lưu ý khi gặp lỗi

- Sau khi sửa .env, dừng và chạy lại backend.
- Kiểm tra đủ các biến trong .env, không chỉ trong .env.example.
- Nếu báo lỗi xác thực 28P01, kiểm tra tài khoản và mật khẩu.
- Nếu không kết nối được, kiểm tra PostgreSQL đang chạy,
  tên database, địa chỉ và cổng.
- Lưu các file mã nguồn trước khi chạy.

## Giới hạn

Backend mặc định lắng nghe tại 127.0.0.1. Máy chủ Express phục vụ danh sách, bộ
quà, giỏ, checkout và Admin COD. Trang chi tiết đầy đủ thuộc DA07. M4.2 dùng
COD và phí giao M3. Voucher thuộc M4.3, Sandbox thuộc M4.5 và quản lý mẫu thuộc
M4.6b. GitHub Pages dùng catalog minh họa cho bản xem trước tĩnh.
