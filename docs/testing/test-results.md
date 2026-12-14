# Kết quả ngày 14/12/2026

Windows, Node.js 26.13.1, PostgreSQL 18 local cô lập. npm test đạt 11/11. Lệnh tạo database thử tên ngẫu nhiên rồi dọn khi kết thúc, cần quyền CREATEDB. Không trỏ test vào Neon.

- Kiểm tra nạp lại migration và seed, bảo vệ checkout, đường dẫn tài nguyên, ảnh sản phẩm, danh mục và tồn, quyền Admin, CRUD danh mục và sản phẩm có biến thể.
- Kiểm tra đăng ký, đăng nhập, báo giá, đơn COD đến hoàn thành, đánh giá trùng, thanh toán mô phỏng, URL cũ, kiểm tra giỏ, phí vận chuyển, điện thoại và import JS.
- Dựng lại từ 20 file SQL cũ, kiểm tra từ chối tự tiếp nhận, hoàn tác, tiếp nhận có xác nhận và so sánh sản phẩm trước và sau. Không kiểm tra trên dữ liệu thật của nhóm.
- npm run check thấy 27 bảng nghiệp vụ, 21 file đã ghi nhận, 10 danh mục, 42 sản phẩm, 34 khu vực cấp tỉnh và 2 mức phí.
- Trình duyệt tại cổng thử 35438 hiển thị 15 thành phẩm, bấm menu Vật tư và dụng cụ mở 18 mục. KC-001 gợi ý KC-002, KC-003 và KC-004. Thêm móc khóa gấu, tải lại và mở giỏ thấy 45.000 đồng.

Chưa xác nhận hết thao tác giao diện trong [phiếu thủ công](test-cases.md), thiết bị di động, SMTP thật, thanh toán bên ngoài, Render, Neon hay môi trường của từng thành viên.
