# Dữ liệu mẫu của Lenly nằm ở đâu?

**Câu trả lời khi thuyết trình** — Render chạy ứng dụng và chứa tệp dữ liệu mẫu đi kèm mã nguồn. Neon lưu dữ liệu nghiệp vụ. Khi chọn “Thật + mẫu”, hệ thống ghép thêm dữ liệu để xem báo cáo. Thao tác này không ghi đơn mẫu vào bảng đơn hàng.

## Ba nguồn dữ liệu khi trình bày

| Nguồn | Nơi lưu | Phạm vi |
|---|---|---|
| `npm run db:demo` | Database PostgreSQL đang cấu hình | Ghi dữ liệu demo khi khởi tạo, độc lập với bộ lọc quản trị |
| `npm run presentation` | Database local riêng `lenly_preview_151226` | Ghép dữ liệu khi đọc các mục được hỗ trợ trên cổng 3010 |
| Render | [Tệp mẫu](../../backend/src/services/preview-data.json) và dữ liệu tạo trong bộ nhớ | [Dịch vụ xem mẫu](../../backend/src/services/preview.js) ghép kết quả truy vấn với dữ liệu Neon |

**Lưu ý khi demo.** Chế độ xem mẫu không cô lập thao tác ghi. Một đơn mới tạo hoặc thay đổi trạng thái vẫn có thể được lưu vào database chính.

## Theo dấu một lần mở Dashboard trên Render

1. Trình duyệt lưu lựa chọn trong localStorage với khóa studio.presentation. Hai trình duyệt có thể hiển thị tổng khác nhau nếu chọn khác chế độ.
2. Khi máy chủ bật tính năng xem mẫu, các yêu cầu GET quản trị được hỗ trợ có tham số presentation=1 sẽ dùng dữ liệu từ backend/src/services/preview-data.json và các bản ghi do preview.js tạo trong bộ nhớ.
3. Backend gửi dữ liệu mẫu tới PostgreSQL trên Neon dưới dạng JSON. Trong câu truy vấn, jsonb_populate_recordset chuyển JSON thành các dòng và UNION ALL ghép chúng với dữ liệu thật. Phần ghép chỉ tồn tại trong truy vấn đó.
4. Chọn “Chỉ dữ liệu thật” để đối chiếu với Neon. Một số ví dụ như voucher mẫu được bổ sung ở giao diện quản trị. Khách chỉ dùng được mã hợp lệ mà backend tra được trong cơ sở dữ liệu.

## Phân biệt với dữ liệu giả lập đã ghi vào bảng

Giá vốn ước tính đã nhập cho sản phẩm vẫn được lưu trong cơ sở dữ liệu. Đơn do nhóm tự đặt thử qua quy trình mua hàng cũng có thể được lưu như đơn thông thường. Bộ lọc không xóa hay tự nhận diện những bản ghi này.

Để minh họa, giữ nguyên kỳ báo cáo, chuyển qua lại hai chế độ rồi so sánh tổng đơn. Kiểm thử tự động trong backend/tests/integration.test.js có tên “Admin preview adds sample orders only to the selected read”.
