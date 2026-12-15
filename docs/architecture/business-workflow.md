# Từ giỏ hàng đến đánh giá

1. Trang sản phẩm tải danh sách và lọc theo danh mục. Màu len có thể dùng chung một thẻ. Chi tiết ưu tiên tối đa ba gợi ý còn hàng cùng danh mục, rồi bổ sung từ cùng nhóm.
2. Khi thêm món, `frontend/js/services/cart.js` gọi `utils/storage.js` trong frontend/js. Giỏ thuộc trình duyệt và địa chỉ web hiện tại. Đổi cổng hoặc đổi giữa localhost và 127.0.0.1 có thể thấy giỏ khác.
3. Checkout yêu cầu phiên khách. Backend tính lại giá, phí và tồn qua cod/quote. Khi tạo đơn, trình duyệt gửi phiên bản báo giá và khóa yêu cầu. Kiểm tra lại trước khi ghi đơn và chi tiết trong giao dịch.
4. Với COD, Admin xác nhận, chuẩn bị, giao, hoàn thành và ghi nhận thu tiền. Với demo, thanh toán chỉ mô phỏng. Trạng thái thanh toán tách biệt trạng thái giao hàng.
5. Người mua có đơn hoàn thành được đánh giá một lần cho mỗi cặp đơn và sản phẩm. Xem [API](../api/API.md) và [quy tắc nghiệp vụ](../archive/architecture/bang-tong-hop-quy-tac-lenly.md).
