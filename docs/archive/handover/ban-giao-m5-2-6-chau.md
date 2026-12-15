# Bàn giao M5.2.6 — Thiết kế Quản trị, Ưu đãi và Thống kê

**Người thực hiện:** Châu  
**Trang chính:** `pages/admin-m4.html`  
**Phạm vi đối chiếu:** F24, F25, F26 trong `REQUIREMENTS.md`

## 1. Phạm vi

- F24 — Quản lý voucher: tạo/sửa, bật/tắt, loại giảm giá, mức giảm, thời hạn, giá trị đơn tối thiểu, giới hạn lượt sử dụng và điều kiện phạm vi.
- F25 — Quản lý người dùng: tra cứu tài khoản, cập nhật vai trò Customer/Admin, khóa/mở khóa tài khoản.
- F26 — Thống kê cửa hàng: lọc theo ngày, tổng giá trị đơn hàng, tiền thực thu, tổng đơn, đơn hủy, khách hàng mới, sản phẩm chờ giao, trạng thái đơn và sản phẩm bán chạy.

## 2. Các file đã cập nhật

| File | Nội dung |
|---|---|
| `pages/admin-m4.html` | Hoàn thiện phần đầu trang, nhận diện Lenly Studio và cấu trúc vùng quản trị; giữ nguyên điểm tải CSS/JS và các hook dữ liệu của ứng dụng. |
| `css/admin-m4.css` | Thiết kế lại toàn bộ hệ thống giao diện quản trị theo bố cục sidebar – workspace; đồng bộ màu sắc, thẻ thống kê, bảng, biểu mẫu, trạng thái và responsive. |
| `js/admin-m4.js` | Bổ sung bộ lọc ngày cho dashboard; trình bày riêng thông tin voucher/người dùng/khuyến mãi; hiển thị trạng thái đơn đặt làm và thanh so sánh sản phẩm bán chạy. |
| `backend/orders/admin.js` | Bổ sung lọc dữ liệu thống kê theo ngày; tách tổng giá trị đơn, tiền thực thu và đơn hủy; loại đơn hủy/hết hạn khỏi giá trị đơn và doanh thu. |
| `backend/orders/m4-routes.js` | Chuyển tham số ngày từ request quản trị đến hàm truy vấn dashboard. |

## 3. Quy tắc trình bày thống kê

- Bộ lọc ngày dùng múi giờ `Asia/Ho_Chi_Minh`; ngày kết thúc được tính trọn ngày.
- Để trống cả hai ngày thì xem toàn bộ dữ liệu.
- Tổng giá trị đơn hàng chỉ cộng đơn chưa hủy/hết hạn.
- Tiền thực thu lấy từ `paid_amount` của đơn mua sẵn và đơn đặt làm; không đồng nhất với tổng giá trị đơn.
- Đơn hủy được thống kê riêng và không cộng vào doanh thu.
- Số khách hàng trong khoảng lọc là số tài khoản Customer được tạo trong khoảng đó, nên giao diện ghi rõ “Khách hàng mới”.
- Sản phẩm bán chạy dựa trên các sản phẩm trong đơn mua sẵn đã hoàn thành, theo dữ liệu hiện có của dự án.

## 4. Kiểm tra đã thực hiện

- Đã chạy `node --check` cho `js/admin-m4.js`, `backend/orders/admin.js` và `backend/orders/m4-routes.js`.
- Chưa xác nhận kiểm thử tích hợp với PostgreSQL hoặc trình duyệt trong môi trường của người dùng. Cần chạy trên máy có cấu hình `.env` và cơ sở dữ liệu của dự án trước khi xác nhận nghiệm thu.

## 5. Hướng dẫn kiểm thử bàn giao

1. Chạy backend theo hướng dẫn trong `backend/README.md`.
2. Mở `pages/admin-m4.html` qua máy chủ local, đăng nhập tài khoản Admin thử nghiệm.
3. Vào Tổng quan, thử lọc từ ngày/đến ngày; thử ngày bắt đầu sau ngày kết thúc và xác nhận hệ thống báo lỗi phù hợp.
4. Đối chiếu tổng giá trị đơn, tiền thực thu và đơn hủy với dữ liệu trong PostgreSQL; thử cả đơn mua sẵn và đơn đặt làm.
5. Vào Voucher, tạo voucher giảm theo phần trăm và voucher giảm số tiền; sửa, tắt/bật và kiểm tra ngày hết hạn, mức tối thiểu, giới hạn lượt.
6. Vào Người dùng, tìm theo email/tên, đổi vai trò, khóa/mở khóa tài khoản; xác nhận tài khoản bị khóa không còn phiên quản trị đang hoạt động.
7. Thử giao diện ở màn hình desktop và điện thoại; kiểm tra không tràn ngang, các trường ngày và nút thao tác vẫn dùng được.

## 6. Giới hạn cần ghi nhận

- Dữ liệu thống kê phụ thuộc dữ liệu đang có trong PostgreSQL; không dùng số liệu minh họa để khẳng định doanh thu thực tế.
- Chỉ số sản phẩm bán chạy hiện dựa trên đơn mua sẵn đã hoàn thành; dữ liệu đơn đặt làm không có cấu trúc dòng sản phẩm tương đương để xếp hạng cùng bảng.
- Cần chạy kiểm thử tích hợp và đối chiếu số liệu thực tế trước khi bàn giao cuối cùng.


## 7. Thiết kế và tổ chức giao diện quản trị

Giao diện quản trị được tổ chức theo mô hình **sidebar – workspace** để tạo cảm giác của một trang Admin độc lập, thay vì các khối chức năng rời rạc. Phần đầu trang sử dụng nền màu nâu mận đậm, hiển thị nhận diện LENLY STUDIO, liên kết quay lại cửa hàng và thao tác đăng xuất. Bên dưới là khu vực giới thiệu ngắn về không gian quản trị.

Thanh điều hướng bên trái được chia thành ba nhóm nghiệp vụ: **Bán hàng** (Tổng quan, Đơn hàng, Hoàn tiền và Hồ sơ đặt làm cũ), **Hàng hóa** (Sản phẩm, Danh mục, Biến thể và tồn, Mẫu bộ quà) và **Cửa hàng** (Voucher, Khuyến mãi, Phí giao và Người dùng). Mục đang được chọn có nền hồng nhạt và dấu nhấn màu rose để người quản trị nhận biết vị trí hiện tại.

Vùng làm việc bên phải thay đổi theo chức năng được chọn. Tại trang Tổng quan, hệ thống đặt bộ lọc thời gian ở đầu nội dung, tiếp theo là các thẻ chỉ số về giá trị đơn hàng, tiền thực thu, tổng đơn, đơn hủy, khách hàng mới và sản phẩm chờ giao. Phần dưới trình bày trạng thái đơn hàng và danh sách sản phẩm bán chạy. Những khu vực quản lý dữ liệu sử dụng thẻ nội dung, danh sách có thể mở rộng, biểu mẫu và nhãn trạng thái để tách biệt thông tin và thao tác.

Bảng màu sử dụng nền sáng, trắng, nâu mận và hồng rose làm màu nhấn, phù hợp với nhận diện của cửa hàng len móc handmade. Các thành phần có khoảng cách, đường viền và bo góc thống nhất; nút, trường nhập và trạng thái được thiết kế đồng bộ. Trên màn hình nhỏ, thanh điều hướng chuyển thành danh sách có thể thu gọn, các cột nội dung xếp dọc và thẻ thống kê tự điều chỉnh để hạn chế tràn ngang.

Thiết kế mới tập trung vào việc cải thiện khả năng quan sát và thao tác, không thay đổi các API nghiệp vụ hoặc quy tắc tính toán hiện có. Các chức năng F24, F25 và F26 tiếp tục được giữ trong hệ thống tương ứng với quản lý voucher, người dùng và thống kê cửa hàng.
