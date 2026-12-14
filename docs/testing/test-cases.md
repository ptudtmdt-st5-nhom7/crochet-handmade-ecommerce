# Phiếu kiểm tra từng máy

Ghi tên người thử, commit, ngày, kết quả thực tế và ảnh đã che thông tin nhạy cảm. Làm theo [kịch bản thực hành](huong-dan-thuc-hanh.md).

| Ca | Thực hiện | Kỳ vọng |
|---|---|---|
| 01 | Cài trên database trống, chạy lại các lệnh | 42 sản phẩm mẫu, giá không cộng dồn |
| 02 | Mở sản phẩm, chuyển vật tư, lọc dụng cụ | Đúng nhóm và có ảnh |
| 03 | Mở KC-001, thêm giỏ, F5, xóa | Ba gợi ý, giỏ giữ món đến khi xóa |
| 04 | Đăng ký, đăng nhập, sửa hồ sơ | Lưu đúng tài khoản |
| 05 | Đặt COD và hoàn thành trên Admin | Trạng thái web khớp bảng cod_orders |
| 06 | Đánh giá hai lần cùng đơn và món | Chỉ lần đầu được lưu |
| 07 | Tạo sản phẩm, biến thể, sửa rồi gỡ | API cập nhật, sau khi gỡ trả 404 |
| 08 | Gợi ý quà theo ngân sách, đổi gợi ý và đưa vào giỏ | Đúng thành phần và tổng tiền |
| 09 | Mở trang đặt làm | Đúng chế độ liên hệ hoặc nhận yêu cầu theo cấu hình |
| 10 | Thanh toán demo | Ghi trạng thái paid khi chọn thành công, không chuyển tiền |
| 11 | Đổi màu, font, thêm cột trên DB thực hành | Trình bày được trước và sau khi sửa |
| 12 | Commit nhánh riêng và tích hợp cập nhật | Không có bí mật hoặc xung đột chưa xử lý |
