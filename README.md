# Lenly Crochet

**Đồ án Phát triển ứng dụng thương mại điện tử · Nhóm 7**

Lenly Crochet giúp khách hàng mua sản phẩm móc len, tự phối bộ quà theo ngân sách hoặc đặt làm theo mẫu. Cửa hàng quản lý đơn, tồn kho và lợi nhuận trên cùng hệ thống.

[Truy cập cửa hàng](https://lenly-crochet-nhom7.onrender.com/) · [Trang quản trị](https://lenly-crochet-nhom7.onrender.com/admin.html) · [Tài liệu dự án](docs/README.md)

## Chức năng chính

| Nghiệp vụ | Cách hoạt động |
|---|---|
| Mua hàng | Tìm sản phẩm, chọn biến thể, áp mã giảm giá, xem phí giao hàng và thanh toán COD hoặc VNPay Sandbox. |
| Chọn quà | Tùy chỉnh các món trong bộ quà và theo dõi tổng tiền theo ngân sách. |
| Đặt làm | Trao đổi qua Zalo hoặc gửi yêu cầu trực tuyến khi cửa hàng bật tính năng. Shop báo giá, xác nhận cọc và cập nhật tiến độ. |
| Sau mua | Theo dõi đơn, hủy khi đủ điều kiện và đánh giá sản phẩm hoặc cả bộ nguyên liệu sau khi nhận hàng. |
| Quản trị | Phân quyền nhân viên, xử lý đơn và hoàn tiền, quản lý sản phẩm, tồn kho, ưu đãi và báo cáo kinh doanh. |

**Cách ghi nhận số liệu.** Đơn còn hiệu lực giữ hàng trước khi xuất kho. Hệ thống trừ tồn khi chuyển sang đang giao và ghi nhận doanh thu khi đơn hoàn thành. Nếu chưa chốt giá vốn, báo cáo dùng định mức nguyên liệu khi đủ dữ liệu.

## Kiến trúc

Trình duyệt chạy HTML, CSS và JavaScript thuần. Node.js và Express phục vụ giao diện cùng API. Backend truy vấn PostgreSQL qua `pg`. Bản trực tuyến dùng Render và Neon.

[Kiến trúc hệ thống](docs/architecture/system-architecture.md) · [ERD](docs/architecture/ERD.md) · [API](docs/api/API.md) · [Đối chiếu UML với mã nguồn](docs/architecture/Doi_chieu.md)

## Chạy trên máy cá nhân

Dùng Node.js 24, npm và PostgreSQL 18. Chạy các lệnh từ thư mục gốc của nhánh `main`.

1. Tạo database PostgreSQL trống, ví dụ `crochet_dev`.
2. Sao chép `backend/.env.example` thành `backend/.env`. Điền thông tin kết nối PostgreSQL, đặt `M3_ADMIN_PASSWORD` riêng từ 12 ký tự và giữ `M4_PAYMENT_MODE=demo` để thử thanh toán.
3. Cài thư viện, tạo cấu trúc dữ liệu và chạy ứng dụng.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run db:demo
npm run check
npm start
```

Mở [cửa hàng](http://127.0.0.1:3000/) hoặc [quản trị](http://127.0.0.1:3000/admin.html) trên cổng mặc định 3000. Lần sau chỉ cần bật PostgreSQL và chạy `npm start`.

- **Đã có dữ liệu?** Đọc [hướng dẫn database](database/README.md) trước khi nạp lại. Lệnh `db:demo` ghi dữ liệu vào database đang cấu hình.
- **Trình bày trên cổng 3010?** Xem [cấu hình nguồn mẫu riêng](scripts/README.md) và [cách phân biệt dữ liệu thật với mẫu](docs/architecture/du-lieu-mau.md).

## Kiểm thử

Chạy `npm test` với tài khoản PostgreSQL local có quyền `CREATEDB`. Bộ kiểm thử tích hợp tự tạo và dọn database thử. Không dùng kết nối Neon cho bước này.

[Hướng dẫn Windows](docs/deployment/local.md) · [Ca kiểm thử](docs/testing/test-cases.md) · [Kết quả và giới hạn](docs/testing/test-results.md)
