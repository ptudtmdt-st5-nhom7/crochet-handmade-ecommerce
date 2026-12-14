# Lenly Crochet · Nhóm 7

Website bán sản phẩm móc len, vật tư và bộ quà. Express phục vụ cả HTML, CSS, JavaScript và API từ cùng một địa chỉ. PostgreSQL lưu dữ liệu nghiệp vụ. Mỗi thành viên dùng một database local riêng.

[Mục lục tài liệu](docs/README.md)

## Chạy lần đầu

1. Cài Git, Node.js 24 kèm npm, PostgreSQL 18, pgAdmin 4 và VS Code. Clone nhánh `refactor/project-structure` rồi mở thư mục chứa file này.
2. Trong pgAdmin, tạo database trống `crochet_dev` hoặc tên riêng. Nếu đã có dữ liệu, đọc [hướng dẫn chuyển đổi](database/README.md) trước.
3. Sao chép `backend/.env.example` thành `backend/.env`, điền tên database, tài khoản và mật khẩu PostgreSQL. Đặt riêng `M3_ADMIN_PASSWORD` dài ít nhất 12 ký tự để demo quản trị. Giữ `M4_PAYMENT_MODE=demo` nếu muốn mô phỏng thanh toán.
4. Trong Terminal ở thư mục gốc, chạy từng dòng. Dừng khi có lỗi.

```sh
npm install
npm run db:migrate
npm run db:seed
npm run db:demo
npm run check
npm start
```

Mở [trang chủ](http://127.0.0.1:3000/), [sản phẩm](http://127.0.0.1:3000/products.html) hoặc [quản trị](http://127.0.0.1:3000/admin.html). Lần sau bật PostgreSQL rồi chạy `npm start`. Dùng `npm run dev` khi cần tự khởi động lại backend sau khi sửa JS. Dừng bằng Ctrl+C.

## Tìm đúng nơi để sửa

| Đường dẫn | Trách nhiệm |
|---|---|
| `frontend/index.html` và `frontend/pages/` | Trang chủ và các trang chức năng |
| `frontend/css/{base,components,pages}` | Kiểu chung, thành phần và từng trang |
| `frontend/js/{api,components,data,pages,services,utils}` | Gọi API, hiển thị và tương tác |
| `frontend/assets/` | Ảnh, banner, logo và biểu tượng |
| `backend/server.js` và `backend/src/` | Khởi động HTTP, xử lý nghiệp vụ và truy vấn |
| `backend/tests/` | Kiểm thử đơn vị và tích hợp bằng `npm test` |
| `database/` | Migration, dữ liệu nền và dữ liệu demo |
| `backend/src/config/payment.js` | Chọn mô phỏng local hoặc VNPay Sandbox theo cấu hình |
| `scripts/check-env.js` | Kiểm tra cấu hình, kết nối, bảng, dữ liệu và cổng |

## Tài liệu thực hành

- [Cài trên Windows và xử lý lỗi](docs/deployment/local.md) · [Bài thực hành vấn đáp và Git](docs/testing/huong-dan-thuc-hanh.md)
- [Kiến trúc](docs/architecture/system-architecture.md) · [ERD](docs/architecture/ERD.md) · [Luồng đặt hàng](docs/architecture/business-workflow.md)
- [API](docs/api/API.md) · [Ca kiểm thử](docs/testing/test-cases.md) · [Kết quả và giới hạn](docs/testing/test-results.md)
- [Yêu cầu](docs/project/REQUIREMENTS.md) · [Kế hoạch](docs/project/PROJECT_PLAN.md) · [Hồ sơ các buổi trước](docs/handover/README.md)

Nhóm dùng GitHub quản lý mã nguồn. Khi triển khai online, Render chạy ứng dụng và Neon cung cấp PostgreSQL. Cấu hình online tách riêng. Trước khi hợp nhất vào nhánh deploy, kiểm tra lại thư mục gốc, lệnh cài đặt và khởi động trên Render vì lockfile nay nằm ở gốc dự án.
