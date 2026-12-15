# Sơ đồ hoạt động Lenly Crochet

[Bảng đối chiếu 25 Sequence, 56 Use Case và 17 Activity](Doi_chieu.md)

Các cột phân theo người thực hiện. AD05 và AD07 ghi trực tiếp tác nhân trong từng bước để tránh đường nối cắt ngang nhiều cột. Đọc theo mũi tên từ chấm bắt đầu đến điểm kết thúc. Mỗi sơ đồ dùng một điểm bắt đầu và một điểm kết thúc. Mũi tên quay lại chỉ bước được lặp khi thỏa điều kiện. Điểm cuối kết thúc lần xử lý, kể cả khi người dùng dừng thử hoặc thao tác bị từ chối.

[Use Case](UseCase.md) · [Sequence Diagram](Sequence.md) · [ERD](ERD.md)

| Mã | Nghiệp vụ | Use Case | Sequence | Tệp |
|---|---|---|---|---|
| AD01 | [Đăng ký tài khoản](#ad01) | UC01 | [SD03](Sequence.md#sd3) | [SVG](activity/svg/AD01_Dang_ky.svg) · [PUML](activity/puml/AD01_Dang_ky.puml) |
| AD02 | [Đăng nhập](#ad02) | UC02 | [SD03](Sequence.md#sd3) | [SVG](activity/svg/AD02_Dang_nhap.svg) · [PUML](activity/puml/AD02_Dang_nhap.puml) |
| AD03 | [Yêu cầu mã OTP](#ad03) | UC03 | [SD04](Sequence.md#sd4) | [SVG](activity/svg/AD03_Quen_mat_khau.svg) · [PUML](activity/puml/AD03_Quen_mat_khau.puml) |
| AD03B | [Xác minh OTP và đặt lại mật khẩu](#ad03b) | UC03 | [SD04](Sequence.md#sd4) | [SVG](activity/svg/AD03B_Dat_lai_mat_khau.svg) · [PUML](activity/puml/AD03B_Dat_lai_mat_khau.puml) |
| AD04 | [Đặt đơn COD](#ad04) | UC10&#42;, UC11, UC12, UC13&#42; | [SD01](Sequence.md#sd1), [SD12](Sequence.md#sd12)&#42;, [SD13](Sequence.md#sd13)&#42; | [SVG](activity/svg/AD04_Dat_hang_COD.svg) · [PUML](activity/puml/AD04_Dat_hang_COD.puml) |
| AD05 | [Thanh toán VNPay Sandbox](#ad05) | UC11&#42;, UC14 | [SD05](Sequence.md#sd5) | [SVG](activity/svg/AD05_VNPay.svg) · [PUML](activity/puml/AD05_VNPay.puml) |
| AD06 | [Tùy chỉnh bộ quà](#ad06) | UC09, UC10&#42; | [SD20](Sequence.md#sd20), [SD12](Sequence.md#sd12)&#42; | [SVG](activity/svg/AD06_Bo_qua.svg) · [PUML](activity/puml/AD06_Bo_qua.puml) |
| AD07 | [Đặt làm theo yêu cầu](#ad07) | UC22, UC23, UC25, UC26&#42;, UC28, UC29 | [SD06](Sequence.md#sd6)&#42; | [SVG](activity/svg/AD07_Dat_lam.svg) · [PUML](activity/puml/AD07_Dat_lam.puml) |
| AD07B | [Sản xuất và giao đơn đặt làm](#ad07b) | UC30 | [SD23](Sequence.md#sd23) | [SVG](activity/svg/AD07B_San_xuat.svg) · [PUML](activity/puml/AD07B_San_xuat.puml) |
| AD08 | [Xử lý và giao đơn mua sẵn](#ad08) | UC33, UC34, UC35 | [SD02](Sequence.md#sd2)&#42;, [SD15](Sequence.md#sd15)&#42;, [SD16](Sequence.md#sd16)&#42;, [SD24](Sequence.md#sd24) | [SVG](activity/svg/AD08_Giao_hang.svg) · [PUML](activity/puml/AD08_Giao_hang.puml) |
| AD09 | [Hủy đơn mua sẵn và hoàn tiền](#ad09) | UC16, UC36, UC37 | [SD08](Sequence.md#sd8), [SD25](Sequence.md#sd25) | [SVG](activity/svg/AD09_Huy_hoan.svg) · [PUML](activity/puml/AD09_Huy_hoan.puml) |
| AD10 | [Đánh giá sản phẩm và bộ nguyên liệu](#ad10) | UC17, UC18 | [SD07](Sequence.md#sd7) | [SVG](activity/svg/AD10_Danh_gia.svg) · [PUML](activity/puml/AD10_Danh_gia.puml) |
| AD11 | [Quản lý tồn kho theo biến thể](#ad11) | UC34&#42;, UC35&#42;, UC42&#42; | [SD02](Sequence.md#sd2)&#42;, [SD14](Sequence.md#sd14), [SD15](Sequence.md#sd15), [SD16](Sequence.md#sd16) | [SVG](activity/svg/AD11_Kho_hang.svg) · [PUML](activity/puml/AD11_Kho_hang.puml) |
| AD12 | [Cấp, đổi và thu hồi quyền nhân viên](#ad12) | UC52 | [SD17](Sequence.md#sd17), [SD18](Sequence.md#sd18) | [SVG](activity/svg/AD12_Phan_quyen.svg) · [PUML](activity/puml/AD12_Phan_quyen.puml) |
| AD13 | [Quản lý sản phẩm](#ad13) | UC38, UC39, UC40 | [SD09](Sequence.md#sd9), [SD10](Sequence.md#sd10), [SD11](Sequence.md#sd11) | [SVG](activity/svg/AD13_San_pham.svg) · [PUML](activity/puml/AD13_San_pham.puml) |
| AD14 | [Quản lý mã giảm giá](#ad14) | UC46&#42; | [SD21](Sequence.md#sd21), [SD22](Sequence.md#sd22) | [SVG](activity/svg/AD14_Voucher.svg) · [PUML](activity/puml/AD14_Voucher.puml) |
| AD15 | [Giá vốn, doanh thu và lợi nhuận](#ad15) | UC45&#42;, UC49&#42; | [SD19](Sequence.md#sd19) | [SVG](activity/svg/AD15_Gia_von.svg) · [PUML](activity/puml/AD15_Gia_von.puml) |

Dấu &#42; chỉ một phần nghiệp vụ. Các mã SD chỉ ra sơ đồ liên quan, có thể chỉ bao quát một phần hoạt động. Dấu — cho biết chưa có sơ đồ tuần tự tương ứng.

<a id="ad01"></a>

## AD01 · Đăng ký tài khoản

Một lần đăng ký thành công tạo cả tài khoản và phiên đăng nhập.

[![Sơ đồ Đăng ký tài khoản](activity/svg/AD01_Dang_ky.svg)](activity/svg/AD01_Dang_ky.svg)

[Đối chiếu mã nguồn](../../backend/src/services/accounts.js)

<a id="ad02"></a>

## AD02 · Đăng nhập

Luồng đăng nhập tài khoản dùng email, số điện thoại hoặc tên đăng nhập quản trị được hỗ trợ.

[![Sơ đồ Đăng nhập](activity/svg/AD02_Dang_nhap.svg)](activity/svg/AD02_Dang_nhap.svg)

[Đối chiếu mã nguồn](../../backend/src/services/accounts.js)

<a id="ad03"></a>

## AD03 · Yêu cầu mã OTP

OTP có hạn 5 phút, tối đa 5 lần thử. Phải đợi ít nhất 60 giây để yêu cầu gửi lại.

[![Sơ đồ Yêu cầu mã OTP](activity/svg/AD03_Quen_mat_khau.svg)](activity/svg/AD03_Quen_mat_khau.svg)

[Đối chiếu mã nguồn](../../backend/src/services/recovery.js)

<a id="ad03b"></a>

## AD03B · Xác minh OTP và đặt lại mật khẩu

Chỉ tăng lượt sai khi mã có đúng định dạng và bản ghi còn hiệu lực. Khi đổi thành công, hệ thống xóa mã và các phiên cũ.

[![Xác minh OTP và đặt lại mật khẩu](activity/svg/AD03B_Dat_lai_mat_khau.svg)](activity/svg/AD03B_Dat_lai_mat_khau.svg)

<a id="ad04"></a>

## AD04 · Đặt đơn COD

AD04 kết thúc khi trả mã đơn hoặc lỗi. AD08 trình bày chi tiết các bước xử lý của nhân viên.

[![Sơ đồ Đặt đơn COD](activity/svg/AD04_Dat_hang_COD.svg)](activity/svg/AD04_Dat_hang_COD.svg)

[Đối chiếu mã nguồn](../../backend/src/services/orders.js)

<a id="ad05"></a>

## AD05 · Thanh toán VNPay Sandbox

Đơn mua sẵn đã ở trạng thái chờ thanh toán. Hai nhánh mô tả thông báo IPN và chuyển hướng trình duyệt độc lập. Chuyển hướng trình duyệt có thể đến trước thông báo của cổng.

[![Sơ đồ Thanh toán VNPay Sandbox](activity/svg/AD05_VNPay.svg)](activity/svg/AD05_VNPay.svg)

[Đối chiếu mã nguồn](../../backend/src/services/payments.js)

<a id="ad06"></a>

## AD06 · Tùy chỉnh bộ quà

Chạm đúng mức tối đa cũng cần xác nhận. Bộ quà chỉ được thêm vào giỏ sau khi kiểm tra thành công.

[![Sơ đồ Tùy chỉnh bộ quà](activity/svg/AD06_Bo_qua.svg)](activity/svg/AD06_Bo_qua.svg)

[Đối chiếu mã nguồn](../../frontend/js/pages/gift-builder.js)

<a id="ad07"></a>

## AD07 · Đặt làm theo yêu cầu

Khi M4_CUSTOM_ORDERS_ONLINE tắt, liên hệ qua Zalo không tự tạo hồ sơ. Cửa hàng có thể nhập hồ sơ từ quản trị. SD06 mô tả nhánh trực tuyến. Xem AD07B và SD23 để theo dõi sản xuất và giao hàng.

[![Sơ đồ Đặt làm theo yêu cầu](activity/svg/AD07_Dat_lam.svg)](activity/svg/AD07_Dat_lam.svg)

[Đối chiếu mã nguồn](../../backend/src/services/custom.js)

<a id="ad07b"></a>

## AD07B · Sản xuất và giao đơn đặt làm

Đơn đủ cọc mới vào hàng chờ. Chỉ giao lại một lần nếu khách đồng ý. Điều kiện 24 giờ của đơn mua sẵn thuộc AD08.

[![Sản xuất và giao đơn đặt làm](activity/svg/AD07B_San_xuat.svg)](activity/svg/AD07B_San_xuat.svg)

<a id="ad08"></a>

## AD08 · Xử lý và giao đơn mua sẵn

Sơ đồ tập trung vào đường giao thành công và ngoại lệ giao thất bại. Hệ thống chỉ xuất kho một lần, kể cả khi giao lại. Giao lại chỉ được thực hiện một lần, trong vòng 24 giờ sau khi khách đồng ý, trước khi hoàn kho và với phí hợp lệ.

[![Sơ đồ Xử lý và giao đơn mua sẵn](activity/svg/AD08_Giao_hang.svg)](activity/svg/AD08_Giao_hang.svg)

[Đối chiếu mã nguồn](../../backend/src/services/fulfillment.js)

<a id="ad09"></a>

## AD09 · Hủy đơn mua sẵn và hoàn tiền

Người yêu cầu là khách hàng hoặc nhân viên có quyền xử lý đơn. Khách chỉ tự hủy đơn của mình khi chờ thanh toán hoặc chờ xác nhận. Hủy đơn, hoàn tiền và hoàn kho là ba thao tác khác nhau.

[![Sơ đồ Hủy đơn mua sẵn và hoàn tiền](activity/svg/AD09_Huy_hoan.svg)](activity/svg/AD09_Huy_hoan.svg)

[Đối chiếu mã nguồn](../../backend/src/services/fulfillment.js)

<a id="ad10"></a>

## AD10 · Đánh giá sản phẩm và bộ nguyên liệu

Luồng dành cho khách đã đăng nhập. Bình luận có thể để trống. Các thành phần của bộ nguyên liệu dùng chung một đánh giá.

[![Sơ đồ Đánh giá sản phẩm và bộ nguyên liệu](activity/svg/AD10_Danh_gia.svg)](activity/svg/AD10_Danh_gia.svg)

[Đối chiếu mã nguồn](../../backend/src/routes/reviews.js)

<a id="ad11"></a>

## AD11 · Quản lý tồn kho theo biến thể

Ba nhánh là các sự kiện độc lập. Lượng đang giữ làm giảm số có thể bán. Xuất kho mới trừ tồn vật lý. Hàng trả về cần được xác nhận riêng. Nhân viên kho nhập hoặc điều chỉnh tồn. Nhân viên xử lý đơn xác nhận xuất và hoàn theo trạng thái đơn.

[![Sơ đồ Quản lý tồn kho theo biến thể](activity/svg/AD11_Kho_hang.svg)](activity/svg/AD11_Kho_hang.svg)

[Đối chiếu mã nguồn](../../backend/src/services/inventory.js)

<a id="ad12"></a>

## AD12 · Cấp, đổi và thu hồi quyền nhân viên

Không yêu cầu tài khoản từng mua hàng. Thu hồi vai trò nhân viên vẫn có thể giữ tài khoản khách hoạt động. Khóa tài khoản sẽ xóa phiên.

[![Sơ đồ Cấp, đổi và thu hồi quyền nhân viên](activity/svg/AD12_Phan_quyen.svg)](activity/svg/AD12_Phan_quyen.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)

<a id="ad13"></a>

## AD13 · Quản lý sản phẩm

Khi dữ liệu liên quan ngăn xóa, hệ thống lưu trữ sản phẩm để bảo toàn lịch sử.

[![Quản lý sản phẩm](activity/svg/AD13_San_pham.svg)](activity/svg/AD13_San_pham.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)

<a id="ad14"></a>

## AD14 · Quản lý mã giảm giá

Mã là khóa cập nhật. Tạm dừng giữ lại lịch sử sử dụng. SD13 mô tả lúc khách nhập mã.

[![Quản lý mã giảm giá](activity/svg/AD14_Voucher.svg)](activity/svg/AD14_Voucher.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)

<a id="ad15"></a>

## AD15 · Giá vốn, doanh thu và lợi nhuận

Doanh thu hiển thị vẫn gồm đơn thiếu giá vốn. Lãi tạm chỉ tính trên phần doanh thu có căn cứ tính giá vốn.

[![Giá vốn, doanh thu và lợi nhuận](activity/svg/AD15_Gia_von.svg)](activity/svg/AD15_Gia_von.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)
