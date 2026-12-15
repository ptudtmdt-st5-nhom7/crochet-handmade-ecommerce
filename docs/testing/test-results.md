# Kết quả kiểm thử Lenly Crochet

## 15/12/2026 · Sau khi tách giao diện quản trị

| Phạm vi | Kết quả trên máy local |
|---|---|
| `npm test` | 34/34 bài đạt, không bỏ qua bài nào |
| `npm run check` | 35 bảng, 10 danh mục, 42 sản phẩm và 34 khu vực cấp tỉnh |
| Quản trị trên cổng 3010 | Đăng nhập, mở 25 mục từ danh sách công cụ và đăng xuất thành công |
| Trang khách hàng | Trang chủ, sản phẩm, tài khoản và giỏ hàng trả HTTP 200 |

Môi trường kiểm tra dùng Node.js 26.13.1 và PostgreSQL local. Kiểm tra mở trang chưa bao gồm mọi thao tác ghi, thanh toán qua cổng ngoài hoặc gửi email thật. Kết quả trên máy local không xác nhận tình trạng bản triển khai trên Render.

## Kết quả ngày 14/12/2026

Windows, Node.js 26.13.1, PostgreSQL 18 local cô lập. npm test đạt 26/26. Lệnh tạo database thử tên ngẫu nhiên rồi dọn khi kết thúc, cần quyền CREATEDB. Không trỏ test vào Neon.

- Kiểm tra nạp lại migration và seed, bảo vệ checkout, đường dẫn tài nguyên, ảnh sản phẩm, danh mục và tồn, quyền Admin, CRUD danh mục và sản phẩm có biến thể.
- Kiểm tra đăng ký, đăng nhập, báo giá, đơn COD đến hoàn thành, đánh giá trùng, thanh toán mô phỏng, URL cũ, kiểm tra giỏ, phí vận chuyển, điện thoại và import JS.
- Dựng lại từ 20 bước SQL cũ theo danh sách [scripts.json](../../backend/tests/fixtures/legacy/scripts.json), kiểm tra từ chối tự tiếp nhận, hoàn tác, tiếp nhận có xác nhận và so sánh sản phẩm trước và sau. Không kiểm tra trên dữ liệu thật của nhóm.
- npm run check thấy 28 bảng, 22 file đã ghi nhận, 10 danh mục, 42 sản phẩm, 34 khu vực cấp tỉnh và 2 mức phí.
- Trình duyệt tại cổng thử 35438 hiển thị 15 thành phẩm, bấm menu Vật tư và dụng cụ mở 18 mục. KC-001 gợi ý KC-002, KC-003 và KC-004. Thêm móc khóa gấu, tải lại và mở giỏ thấy 45.000 đồng.

- Kiểm thử VNPay dùng khóa ngẫu nhiên và phản hồi IPN giả lập qua HTTP local. Kiểm tra chữ ký sai, thông báo thành công, thông báo lặp và kết quả cho khách lẫn quản trị. Chưa xác nhận thanh toán trọn luồng tại cổng bên ngoài.

Chưa xác nhận hết thao tác giao diện trong [phiếu thủ công](test-cases.md), thiết bị di động, SMTP thật, thanh toán bên ngoài, Render, Neon hay môi trường của từng thành viên.

- Kiểm tra giá và tồn kho dự phòng khớp danh mục mẫu, sau khi tải API chỉ dùng dữ liệu máy chủ. Xác minh nội dung 20 bước SQL cũ bằng SHA-256 sau khi chuẩn hóa xuống dòng.

- Đăng nhập khách và quản trị bằng mật khẩu riêng đều thành công khi nhập đúng sau sáu lần sai cùng IP.
