# Từ GitHub đến đơn hàng đầu tiên trên Windows

## 1 · Mở đúng dự án

Cài Git, Node.js 24 kèm npm, PostgreSQL 18 kèm pgAdmin 4 và VS Code. Ghi nhớ mật khẩu đã tự đặt cho PostgreSQL. Mở GitHub Desktop → File → Clone repository → chọn repo và thư mục lưu → Clone. Chọn nhánh `refactor/project-structure`, bấm Open in Visual Studio Code. Nếu chỉ tải ZIP, giải nén rồi dùng File → Open Folder. Muốn thực hành pull và push hãy dùng bản clone.

Để tải đúng bản đã kiểm thử bằng Git, mở CMD tại thư mục cha và chạy từng dòng. Nếu đã clone bằng GitHub Desktop, bỏ qua bước này.

```cmd
git clone --branch refactor/project-structure --single-branch https://github.com/ptudtmdt-st5-nhom7/crochet-handmade-ecommerce.git
cd crochet-handmade-ecommerce
code .
```

Chọn Terminal → New Terminal. Thư mục hiện tại phải có `frontend`, `backend`, `database` và `package.json`. Kiểm tra `node -v`, `npm -v` và `git --version`. Nếu PowerShell chặn npm.ps1, dùng `npm.cmd` thay cho `npm` hoặc mở terminal Command Prompt.

## 2 · Tự tạo database và cấu hình

Trong pgAdmin, mở Servers → PostgreSQL → Databases → chuột phải → Create → Database. Tạo `crochet_dev` và Save. Nếu tên đó đang có dữ liệu, tạo tên mới như `lenly_practice` để tập, giữ nguyên bản cũ.

Trong VS Code chọn `backend/.env.example`, Ctrl+C, Ctrl+V trong cùng thư mục. Đổi tên bản sao thành `.env`. Điền các dòng sau bằng thông tin máy mình, giữ lại các dòng khác của mẫu rồi Ctrl+S.

```dotenv
PORT=3000
HOST=127.0.0.1
PGHOST=127.0.0.1
PGPORT=5432
PGDATABASE=crochet_dev
PGUSER=postgres
PGPASSWORD=
M3_ADMIN_PASSWORD=
M3_SECURE_COOKIES=0
M4_PAYMENT_MODE=demo
```

Điền mật khẩu PostgreSQL ở PGPASSWORD, dùng dấu nháy đôi nếu có ký tự #. Đặt mật khẩu quản trị web riêng từ 12 đến 256 ký tự. Đừng đưa file thật lên GitHub hoặc chia sẻ màn hình có mật khẩu. Dùng tên database đã tạo. PORT là cổng HTTP, PGPORT là cổng PostgreSQL. Khi chạy local, bỏ DATABASE_URL khỏi cả Terminal và file. Không nhập chuỗi Neon. Có thể dùng COD mà không cấu hình thanh toán mô phỏng.

### Phương thức thanh toán

Giữ `M4_PAYMENT_MODE=demo` trong bản local để thấy tùy chọn mô phỏng tại checkout. Chế độ này yêu cầu web và PostgreSQL chạy trên máy cá nhân. Không nhập thẻ thật. Để chỉ dùng COD, bỏ trống chế độ và các biến VNPay.

Trên Render, đặt `M4_PAYMENT_MODE=vnpay`, khai báo `M4_PUBLIC_ORIGIN` bằng địa chỉ HTTPS gốc, cùng `M4_VNPAY_TMN_CODE` và `M4_VNPAY_HASH_SECRET` trong Environment. URL nhận IPN là địa chỉ gốc cộng `/api/order-flow/payments/vnpay/ipn`. Khi chuyển tên miền, cập nhật cả hai nơi. Đường dẫn trả khách về là `/payment.html`.

Sau khi đổi cấu hình, khởi động lại và mở `/api/order-flow/payments/config`. Giá trị `provider` cho biết chế độ đang bật. Chỉ xác nhận đơn đã trả tiền sau khi backend ghi nhận kết quả.

## 3 · Khởi tạo từ thư mục gốc

| Thứ tự | Lệnh | Điều cần quan sát |
|---|---|---|
| 1 | `npm install` | npm đọc workspace backend, cài thư viện theo lockfile chung |
| 2 | `npm run db:migrate` | Tạo bảng và lịch sử trong database đã chọn |
| 3 | `npm run db:seed` | Nạp danh mục, khu vực và phí vận chuyển |
| 4 | `npm run db:demo` | Nạp sản phẩm và khuyến mãi mẫu để thực hành |
| 5 | `npm run db:status` | Kiểm tra từng file đã áp dụng hoặc còn chờ |
| 6 | `npm run check` | Kiểm tra môi trường, trạng thái dữ liệu và cổng |
| 7 | `npm start` | Giữ terminal mở khi web đang chạy |

Tại pgAdmin, chọn đúng database → Schemas → public → Tables → Refresh. Mở Query Tool của database đó và nhấn F5 với truy vấn sau.

```sql
SELECT current_database(), count(*) AS so_san_pham FROM public.products;
```

Bản demo mới có 42 sản phẩm trong SQL. Trang thành phẩm chỉ hiển thị 15, vật tư và dụng cụ hiển thị 18 mục vì nhiều màu len được gom lại. Mở http://127.0.0.1:3000/health/db để đối chiếu tên database, rồi /api/products và /products.html. Dùng đúng cổng trong Terminal. Mở /register.html để đăng ký tài khoản khách với email thử và mật khẩu ít nhất 10 ký tự. Đăng nhập, thêm một sản phẩm, chọn địa chỉ và đặt COD. Kiểm tra đơn theo [bài thực hành](../testing/huong-dan-thuc-hanh.md).

## 4 · Khi gặp lỗi

Nếu VS Code báo lỗi T-SQL tại `btrim` hoặc `JSONB`, chọn chế độ PostgreSQL cho file SQL. Nếu chỉ có tiện ích MSSQL, tắt riêng `mssql.intelliSense.enableErrorChecking` trong Workspace của dự án này. Dùng PostgreSQL và `npm test` để kiểm tra thực tế.


| Dấu hiệu | Kiểm tra |
|---|---|
| Không tìm thấy script | Kiểm tra nhánh và thư mục gốc, chạy `npm run` để xem danh sách |
| ECONNREFUSED | Kiểm tra dịch vụ PostgreSQL trong Services, PGHOST và PGPORT |
| 28P01 | Kiểm tra PGUSER và PGPASSWORD, lưu file rồi khởi động lại server |
| 42P01 | Đối chiếu tên database với /health/db, đọc lịch sử và tên bảng thiếu trước khi chạy migration |
| EADDRINUSE | Dừng đúng server cũ bằng Ctrl+C hoặc đổi PORT. Tránh dừng tiến trình chưa xác định |
| Web hiện giao diện nhưng không có sản phẩm | Xem /api/products, kiểm tra đã nạp demo và chọn đúng cổng. Mở qua Express thay vì Live Server |
| Không đăng nhập được Admin | Dùng /admin.html và mật khẩu M3_ADMIN_PASSWORD, khởi động lại sau khi sửa .env |

Lần sau bật dịch vụ PostgreSQL rồi chạy `npm start`. Chỉ cần mở pgAdmin khi muốn quản trị dữ liệu. Sau khi cập nhật code, kiểm tra lockfile, đọc `npm run db:status` và áp dụng các file mới theo thứ tự. Chạy `npm test` trong terminal thứ hai bằng tài khoản local có quyền CREATEDB. Test tự tạo và dọn database tạm riêng.
