# Use Case của Lenly Crochet

[Bảng đối chiếu 25 Sequence, 56 Use Case và 17 Activity](Doi_chieu.md)

[Phóng to sơ đồ tổng quan](usecase/svg/00_Tong_quan.svg) · [Mã PlantUML](usecase/puml/00_Tong_quan.puml)

![Các mục tiêu chính của khách và cửa hàng](usecase/svg/00_Tong_quan.svg)

## Cách đọc và phạm vi

Mỗi hình elip là một mục tiêu. Đường nối thể hiện tác nhân tham gia. Mũi tên tam giác hướng về vai trò tổng quát. Mũi tên **include** hướng tới hành vi cần thực hiện, **extend** hướng về ca sử dụng gốc khi có điều kiện. Thứ tự thao tác nằm trong [Sequence Diagram](Sequence.md).

Người mua có thể xem hàng và dùng giỏ trước khi đăng nhập. Khách vãng lai có thể tra cứu đơn cũ bằng thông tin đối chiếu. Đặt đơn mới trên web cần phiên khách hàng. Dịch vụ email, VNPay Sandbox và Zalo nằm ngoài phạm vi ứng dụng. PostgreSQL là thành phần nội bộ.

## Quyền quản trị

| Vai trò | Phạm vi |
|---|---|
| Bán hàng | Đơn hàng và đặt làm |
| Kho | Sản phẩm, biến thể, danh mục và bộ quà |
| Quản lý | Cả hai nhóm trên, thêm Dashboard, đánh giá, giá vốn, chi phí, dòng tiền, voucher, khuyến mãi và phí giao hàng |
| Quản trị viên | Toàn bộ chức năng, gồm hoàn tiền, định mức, khách hàng, phân quyền, báo cáo chuyên sâu, cài đặt và nhật ký |

Các hình chi tiết ghi vai trò tối thiểu. Quyền của quản lý bao gồm bán hàng và kho. Quản trị viên có thể thực hiện các nghiệp vụ của quản lý. Các vai trò trên mô tả phạm vi quyền, không yêu cầu tài khoản giữ nhiều vai trò cùng lúc. Đăng nhập quản trị là điều kiện chung. Backend kiểm tra quyền khi nhận yêu cầu.

## Đối chiếu với 25 sơ đồ tuần tự

Dấu &#42; đánh dấu phần chỉ được minh họa một phần. Dấu — chỉ nghiệp vụ chưa có sơ đồ tuần tự riêng. SD06 mô tả trường hợp bật đặt làm trực tuyến. Cấu hình local đã kiểm tra đang tắt tính năng này, khách liên hệ qua Zalo. Hồ sơ cũ vẫn được giữ.

## 1. Tài khoản và truy cập

[Phóng to SVG](usecase/svg/01_Tai_khoan.svg) · [Mã PlantUML](usecase/puml/01_Tai_khoan.puml)

![Tài khoản và truy cập](usecase/svg/01_Tai_khoan.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| <a id="uc01"></a>UC01 | Đăng ký tài khoản | [SD03](Sequence.md#sd3) | Email hoặc số điện thoại trùng bị từ chối. Đăng ký thành công tạo phiên. |
| <a id="uc02"></a>UC02 | Đăng nhập | [SD03](Sequence.md#sd3) | Xác thực thông tin, mở phiên và áp dụng lựa chọn ghi nhớ. |
| UC03 | Khôi phục mật khẩu | [SD04](Sequence.md#sd4) | Cần email đã đăng ký và đang hoạt động. OTP hợp lệ cho phép đổi mật khẩu và hủy phiên cũ. |
| UC04 | Cập nhật hồ sơ và avatar | — | Chọn ảnh trong danh sách có sẵn. Thông tin hiển thị cùng tài khoản được cập nhật. |
| UC05 | Quản lý sổ địa chỉ | — | Thêm, sửa, xóa hoặc chọn địa chỉ mặc định của mình. |
| UC06 | Đổi mật khẩu | — | Kiểm tra mật khẩu hiện tại trước khi ghi mật khẩu mới. |
| UC07 | Đăng xuất | — | Kết thúc phiên hiện tại. |

## 2. Chọn hàng và thanh toán

[Phóng to SVG](usecase/svg/02_Mua_hang.svg) · [Mã PlantUML](usecase/puml/02_Mua_hang.puml)

![Chọn hàng và thanh toán](usecase/svg/02_Mua_hang.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC08 | Tìm và xem sản phẩm | — | Tìm kiếm, lọc và xem chi tiết, biến thể và đánh giá. |
| <a id="uc09"></a>UC09 | Tùy chỉnh bộ quà | [SD20](Sequence.md#sd20) | Chọn thành phần theo cấu hình bộ quà và ngân sách. |
| UC10 | Quản lý giỏ hàng | [SD12](Sequence.md#sd12), [SD20](Sequence.md#sd20)&#42; | Thêm, đổi số lượng hoặc bỏ hàng. Giỏ lưu trên trình duyệt. |
| <a id="uc11"></a>UC11 | Đặt đơn mua sẵn | [SD01](Sequence.md#sd1), [SD05](Sequence.md#sd5)&#42; | Cần tài khoản khách. Đơn COD chờ xác nhận. Đơn trực tuyến chờ thanh toán. |
| UC12 | Xem báo giá đơn hàng | [SD01](Sequence.md#sd1), [SD13](Sequence.md#sd13)&#42; | Tính lại giá, tồn khả dụng, ưu đãi và phí giao trước khi lưu đơn. |
| UC13 | Áp dụng mã giảm giá | [SD13](Sequence.md#sd13) | Chỉ xét khi có mã. Kiểm tra điều kiện, hiệu lực và lượt dùng khi tính giá. |
| <a id="uc14"></a>UC14 | Thanh toán qua VNPay | [SD05](Sequence.md#sd5) | Áp dụng khi chọn thanh toán trực tuyến và cổng được cấu hình. Backend xác minh giao dịch. |

## 3. Theo dõi đơn và đánh giá

[Phóng to SVG](usecase/svg/03_Sau_mua.svg) · [Mã PlantUML](usecase/puml/03_Sau_mua.puml)

![Theo dõi đơn và đánh giá](usecase/svg/03_Sau_mua.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC15 | Xem lịch sử và chi tiết đơn | — | Chỉ xem đơn của tài khoản hiện tại. |
| UC16 | Hủy đơn của mình | [SD08](Sequence.md#sd8) | Cần lý do. Khách chỉ hủy khi chờ thanh toán hoặc chờ xác nhận. |
| <a id="uc17"></a>UC17 | Đánh giá sản phẩm lẻ | [SD07](Sequence.md#sd7) | Đơn đã giao, mỗi sản phẩm một lần mỗi đơn. Chọn 1–5 sao, có thể bỏ trống lời nhận xét. |
| UC18 | Đánh giá bộ nguyên liệu | [SD07](Sequence.md#sd7) | Mỗi nhóm trong đơn đủ điều kiện nhận một đánh giá chung. |
| UC19 | Tra cứu đơn vãng lai | — | Phải cung cấp thông tin khớp đơn vãng lai đã có. |
| UC20 | Hủy đơn vãng lai | — | Xác minh đơn và kiểm tra trạng thái trước khi hủy. |
| UC21 | Đánh giá đơn vãng lai | — | Xác minh thông tin đơn trước khi đánh giá sản phẩm đủ điều kiện. |

## 4. Đặt làm theo yêu cầu

[Phóng to SVG](usecase/svg/04_Dat_lam.svg) · [Mã PlantUML](usecase/puml/04_Dat_lam.puml)

![Đặt làm theo yêu cầu](usecase/svg/04_Dat_lam.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC22 | Liên hệ đặt làm qua Zalo | — | Mở liên kết liên hệ. Trao đổi ngoài website không tự tạo bản ghi. |
| <a id="uc23"></a>UC23 | Gửi yêu cầu trực tuyến | [SD06](Sequence.md#sd6) | Cần đăng nhập và bật M4_CUSTOM_ORDERS_ONLINE=1. Khi tắt, API tạo yêu cầu của khách trả 403. |
| UC24 | Theo dõi và bổ sung yêu cầu | — | Khách đăng nhập xem hồ sơ của mình và bổ sung khi được phép. |
| UC25 | Phản hồi báo giá | [SD06](Sequence.md#sd6) | Kiểm tra phiên bản và thời hạn. Chấp nhận tạo đơn chờ cọc, từ chối không tạo đơn. |
| UC26 | Thanh toán tiền cọc | [SD06](Sequence.md#sd6)&#42; | Khi thanh toán cọc thành công, đơn vào hàng chờ làm. |
| UC27 | Hủy yêu cầu đặt làm | — | Chỉ khi trạng thái cho phép. Đơn đã hình thành chỉ cho khách hủy lúc chờ cọc. |
| UC28 | Lập hồ sơ đặt làm | — | Nhân viên nhập yêu cầu tiếp nhận trực tiếp vào quản trị. |
| UC29 | Duyệt yêu cầu và báo giá | [SD06](Sequence.md#sd6)&#42; | Yêu cầu bổ sung hoặc lập báo giá có phiên bản, hạn giao và mức cọc. |
| UC30 | Cập nhật tiến độ đặt làm | [SD06](Sequence.md#sd6)&#42;, [SD23](Sequence.md#sd23) | Kiểm tra cọc trước khi bắt đầu làm. Theo dõi đóng gói, giao và hoàn thành. |

## 5. Xử lý đơn và hoàn tiền

[Phóng to SVG](usecase/svg/05_Ban_hang.svg) · [Mã PlantUML](usecase/puml/05_Ban_hang.puml)

![Xử lý đơn và hoàn tiền](usecase/svg/05_Ban_hang.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC31 | Tạo đơn tại cửa hàng | — | Lập báo giá và tạo đơn từ trang quản trị. |
| UC32 | Tra cứu và sửa đơn | — | Xem chi tiết, ghi chú hoặc sửa thông tin nhận hàng khi được phép. |
| UC33 | Xác nhận và chuẩn bị đơn | [SD02](Sequence.md#sd2) | Chuyển từng bước theo trạng thái hiện tại. |
| UC34 | Giao hàng và xác nhận thu tiền | [SD02](Sequence.md#sd2), [SD15](Sequence.md#sd15)&#42; | Khi chuyển sang đang giao, xuất kho một lần. Hoàn thành COD cần xác nhận đã thu. |
| UC35 | Xử lý giao thất bại | [SD16](Sequence.md#sd16)&#42;, [SD24](Sequence.md#sd24) | Ghi lý do và xử lý giao lại hoặc hủy theo điều kiện. |
| UC36 | Hủy đơn từ quản trị | [SD25](Sequence.md#sd25) | Phạm vi hủy của nhân viên khác khách. Kiểm tra tiền phải hoàn và tình trạng kho. |
| UC37 | Xử lý hoàn tiền | [SD08](Sequence.md#sd8) | Quản trị viên ghi nhận đang hoàn, thành công hoặc thất bại và đồng bộ trạng thái thanh toán. |

## 6. Hàng hóa và tồn kho

[Phóng to SVG](usecase/svg/06_Hang_hoa.svg) · [Mã PlantUML](usecase/puml/06_Hang_hoa.puml)

![Hàng hóa và tồn kho](usecase/svg/06_Hang_hoa.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC38 | Thêm sản phẩm | [SD09](Sequence.md#sd9) | Kiểm tra mã và tạo biến thể mặc định cùng giao dịch. |
| UC39 | Cập nhật sản phẩm | [SD10](Sequence.md#sd10) | Sửa thông tin chung hoặc bật, tắt bán. Giá và tồn được quản lý theo biến thể. |
| UC40 | Xóa sản phẩm | [SD11](Sequence.md#sd11) | Nếu ràng buộc ngăn xóa hoặc có tham chiếu đặt làm thì chuyển sang lưu trữ. |
| UC41 | Quản lý danh mục | — | Tạo, sửa và kiểm tra liên kết trước khi xóa. |
| UC42 | Quản lý biến thể và tồn kho | [SD14](Sequence.md#sd14)&#42;, [SD15](Sequence.md#sd15)&#42;, [SD16](Sequence.md#sd16)&#42; | Cập nhật giá, số lượng và theo dõi hàng đang giữ. Không hạ tồn xuống dưới lượng đã giữ. |
| UC43 | Quản lý bộ quà | — | Quản lý bộ quà và các biến thể thành phần. |
| UC44 | Quản lý định mức nguyên liệu | — | Quản trị viên quản lý định mức theo sản phẩm để hỗ trợ tính giá vốn. |

## 7. Điều hành cửa hàng

[Phóng to SVG](usecase/svg/07_Kinh_doanh.svg) · [Mã PlantUML](usecase/puml/07_Kinh_doanh.puml)

![Điều hành cửa hàng](usecase/svg/07_Kinh_doanh.svg)

| Mã | Mục tiêu | Sequence | Điều kiện và kết quả |
|---|---|---|---|
| UC45 | Xem Dashboard | [SD02](Sequence.md#sd2)&#42;, [SD19](Sequence.md#sd19)&#42; | Xem chỉ số theo kỳ. Khi tính năng xem mẫu được bật, cần phân biệt dữ liệu thật và dữ liệu ghép mẫu. |
| UC46 | Quản lý voucher và khuyến mãi | [SD21](Sequence.md#sd21)&#42;, [SD22](Sequence.md#sd22)&#42; | Thiết lập điều kiện ưu đãi và thời hạn. Voucher mẫu trên quản trị không tự trở thành mã dùng được. |
| UC47 | Quản lý đánh giá | — | Xem và xử lý đánh giá của khách. |
| UC48 | Quản lý phí giao hàng | — | Thiết lập mức phí áp dụng khi báo giá. |
| UC49 | Theo dõi giá vốn | [SD19](Sequence.md#sd19)&#42; | Đối chiếu giá vốn đã nhập với phần ước tính. |
| UC50 | Quản lý chi phí và dòng tiền | — | Theo dõi thu, chi và giao dịch theo nguồn dữ liệu. |
| UC51 | Quản lý khách hàng | — | Tra cứu và quản lý hồ sơ khách. |
| UC52 | Cấp, đổi và thu hồi quyền | [SD17](Sequence.md#sd17), [SD18](Sequence.md#sd18) | Tìm tài khoản đã đăng ký, kể cả khi chưa mua hàng. Thay đổi vai trò và kiểm tra lại quyền truy cập. |
| UC53 | Xem báo cáo chuyên sâu | — | Xem báo cáo bán hàng, khách hàng, tồn kho, tài chính và lợi nhuận theo quyền. |
| UC54 | Cài đặt và xem nhật ký | — | Quản lý cấu hình và tra cứu lịch sử thao tác. |
| UC55 | Đăng nhập quản trị | — | Dùng thông tin quản trị được cấu hình hoặc phiên tài khoản đã được cấp quyền. Giao diện hiển thị theo quyền thực tế. |
| UC56 | Đăng xuất quản trị | — | Kết thúc phiên truy cập trang quản trị. |

## Ví dụ đặc tả UC11 – Đặt đơn mua sẵn

**Tác nhân chính** là khách đã đăng nhập. Khách bắt đầu từ giỏ hàng có sản phẩm, chọn địa chỉ giao và phương thức thanh toán.

1. Khách kiểm tra các dòng hàng và có thể nhập mã giảm giá.
2. Hệ thống tính báo giá UC12. Nếu khách nhập mã, hệ thống kiểm tra điều kiện áp dụng UC13.
3. Khách xác nhận đặt hàng. Hệ thống kiểm tra lại phiên, biến thể, tồn khả dụng và phiên bản báo giá.
4. Hệ thống lưu đơn cùng các dòng hàng trong một giao dịch. Đơn COD chờ xác nhận. Đơn trực tuyến chờ thanh toán qua UC14.

**Ngoại lệ** gồm hết hàng, mã không hợp lệ hoặc báo giá đã thay đổi. Khách cần kiểm tra lại trước khi tạo đơn. Nếu cùng yêu cầu đã được ghi thành công, gửi lại đúng khóa và nội dung sẽ trả về đơn cũ.

**Kết quả** là một mã đơn có thể tra cứu. Đơn vừa tạo chưa làm tăng doanh thu hoàn thành.

## Nguồn đối chiếu

- [Phân quyền và đơn mua sẵn](../../backend/src/routes/orders.js), [tài khoản, đặt làm và quản trị](../../backend/src/routes/store.js), [đánh giá](../../backend/src/routes/reviews.js).
- [Điều kiện thanh toán](../../backend/src/controllers/order.controller.js), [xử lý giao hàng](../../backend/src/services/fulfillment.js), [nghiệp vụ quản trị](../../backend/src/services/admin.js).
- [Menu quản trị](../../frontend/js/pages/admin.js), [giỏ hàng](../../frontend/js/pages/cart-page.js), [chọn quà](../../frontend/js/pages/gift-builder.js), [đặt làm](../../frontend/js/pages/custom.js).
