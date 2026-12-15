# Sơ đồ tuần tự Lenly Crochet

[Bảng đối chiếu 25 Sequence, 56 Use Case và 17 Activity](Doi_chieu.md)

Mỗi hình mô tả một tình huống nghiệp vụ. Đọc từ trên xuống. Nét đứt dọc là đường sống. Thanh chữ nhật biểu diễn thời gian xử lý. Mũi tên nét đứt biểu diễn phản hồi. Các nhánh dùng điều kiện trong ngoặc vuông. API được lược tiền tố /api/order-flow. Tài khoản khách phải đăng nhập khi đặt hàng. Các bước đọc ghi đơn giản có thể gộp phản hồi.

| Hình | Nghiệp vụ | Tệp dùng cho báo cáo |
|---|---|---|
| 1 | [Đặt hàng COD](#sd1) | [SVG](sequence/svg/01_Dat_hang_COD.svg) · [PlantUML](sequence/puml/01_Dat_hang_COD.puml) |
| 2 | [Giao hàng COD và cập nhật Dashboard](#sd2) | [SVG](sequence/svg/02_Xu_ly_COD.svg) · [PlantUML](sequence/puml/02_Xu_ly_COD.puml) |
| 3 | [Đăng ký và đăng nhập](#sd3) | [SVG](sequence/svg/03_Tai_khoan.svg) · [PlantUML](sequence/puml/03_Tai_khoan.puml) |
| 4 | [Khôi phục mật khẩu qua email](#sd4) | [SVG](sequence/svg/04_OTP.svg) · [PlantUML](sequence/puml/04_OTP.puml) |
| 5 | [Thanh toán VNPay Sandbox](#sd5) | [SVG](sequence/svg/05_VNPay.svg) · [PlantUML](sequence/puml/05_VNPay.puml) |
| 6 | [Đặt làm theo yêu cầu](#sd6) | [SVG](sequence/svg/06_Dat_lam.svg) · [PlantUML](sequence/puml/06_Dat_lam.puml) |
| 7 | [Đánh giá đơn đã giao](#sd7) | [SVG](sequence/svg/07_Danh_gia.svg) · [PlantUML](sequence/puml/07_Danh_gia.puml) |
| 8 | [Khách hủy đơn mua sẵn và xử lý hoàn tiền](#sd8) | [SVG](sequence/svg/08_Huy_hoan.svg) · [PlantUML](sequence/puml/08_Huy_hoan.puml) |
| 9 | [Thêm sản phẩm](#sd9) | [SVG](sequence/svg/09_Them_san_pham.svg) · [PlantUML](sequence/puml/09_Them_san_pham.puml) |
| 10 | [Cập nhật sản phẩm](#sd10) | [SVG](sequence/svg/10_Sua_san_pham.svg) · [PlantUML](sequence/puml/10_Sua_san_pham.puml) |
| 11 | [Xóa sản phẩm](#sd11) | [SVG](sequence/svg/11_Xoa_san_pham.svg) · [PlantUML](sequence/puml/11_Xoa_san_pham.puml) |
| 12 | [Quản lý giỏ hàng](#sd12) | [SVG](sequence/svg/12_Gio_hang.svg) · [PlantUML](sequence/puml/12_Gio_hang.puml) |
| 13 | [Áp dụng mã giảm giá](#sd13) | [SVG](sequence/svg/13_Voucher.svg) · [PlantUML](sequence/puml/13_Voucher.puml) |
| 14 | [Nhập kho theo biến thể](#sd14) | [SVG](sequence/svg/14_Nhap_kho.svg) · [PlantUML](sequence/puml/14_Nhap_kho.puml) |
| 15 | [Giữ hàng và xuất kho](#sd15) | [SVG](sequence/svg/15_Giu_xuat_kho.svg) · [PlantUML](sequence/puml/15_Giu_xuat_kho.puml) |
| 16 | [Hoàn kho sau khi nhận lại hàng](#sd16) | [SVG](sequence/svg/16_Hoan_kho.svg) · [PlantUML](sequence/puml/16_Hoan_kho.puml) |
| 17 | [Cấp hoặc đổi quyền nhân viên](#sd17) | [SVG](sequence/svg/17_Cap_quyen.svg) · [PlantUML](sequence/puml/17_Cap_quyen.puml) |
| 18 | [Thu hồi quyền nhân viên](#sd18) | [SVG](sequence/svg/18_Thu_hoi_quyen.svg) · [PlantUML](sequence/puml/18_Thu_hoi_quyen.puml) |
| 19 | [Giá vốn và lợi nhuận trên Dashboard](#sd19) | [SVG](sequence/svg/19_Gia_von_loi_nhuan.svg) · [PlantUML](sequence/puml/19_Gia_von_loi_nhuan.puml) |
| 20 | [Tùy chỉnh bộ quà theo ngân sách](#sd20) | [SVG](sequence/svg/20_Tuy_chinh_bo_qua.svg) · [PlantUML](sequence/puml/20_Tuy_chinh_bo_qua.puml) |
| 21 | [Tạo mã giảm giá](#sd21) | [SVG](sequence/svg/21_Tao_voucher.svg) · [PUML](sequence/puml/21_Tao_voucher.puml) |
| 22 | [Cập nhật và tạm dừng mã giảm giá](#sd22) | [SVG](sequence/svg/22_Sua_voucher.svg) · [PUML](sequence/puml/22_Sua_voucher.puml) |
| 23 | [Xử lý đơn đặt làm sau khi duyệt](#sd23) | [SVG](sequence/svg/23_Tien_do_dat_lam.svg) · [PUML](sequence/puml/23_Tien_do_dat_lam.puml) |
| 24 | [Giao thất bại và giao lại đơn mua sẵn](#sd24) | [SVG](sequence/svg/24_Giao_lai.svg) · [PUML](sequence/puml/24_Giao_lai.puml) |
| 25 | [Hủy đơn mua sẵn từ quản trị](#sd25) | [SVG](sequence/svg/25_Huy_don_quan_tri.svg) · [PUML](sequence/puml/25_Huy_don_quan_tri.puml) |

<a id="sd1"></a>

## 1. Đặt hàng COD

Vì sao bấm hai lần có thể chỉ tạo một đơn? Backend nhận diện yêu cầu gửi lại bằng cùng khóa và cùng nội dung. Hai khóa khác nhau vẫn có thể tạo hai đơn.

![Đặt hàng COD](sequence/svg/01_Dat_hang_COD.svg)

Nguồn đối chiếu trong [orders.js](../../backend/src/services/orders.js).

<a id="sd2"></a>

## 2. Giao hàng COD và cập nhật Dashboard

Xuất kho diễn ra khi giao hàng. Doanh thu hoàn thành chỉ tính đơn đã hoàn thành thuộc kỳ báo cáo. Dashboard kiểm tra thay đổi định kỳ, có thể tạm hoãn khi người dùng đang nhập liệu.

![Giao hàng COD và cập nhật Dashboard](sequence/svg/02_Xu_ly_COD.svg)

Nguồn đối chiếu trong [fulfillment.js](../../backend/src/services/fulfillment.js) và [admin.js](../../frontend/js/pages/admin.js).

<a id="sd3"></a>

## 3. Đăng ký và đăng nhập

Đăng ký thành công cũng mở phiên đăng nhập. Người dùng không phải đăng nhập lần thứ hai.

![Đăng ký và đăng nhập](sequence/svg/03_Tai_khoan.svg)

Nguồn đối chiếu trong [accounts.js](../../backend/src/services/accounts.js).

<a id="sd4"></a>

## 4. Khôi phục mật khẩu qua email

Mã chỉ dùng được một lần. Sau khi đổi mật khẩu thành công, các phiên đăng nhập cũ bị xóa.

![Khôi phục mật khẩu qua email](sequence/svg/04_OTP.svg)

Nguồn đối chiếu trong [recovery.js](../../backend/src/services/recovery.js).

<a id="sd5"></a>

## 5. Thanh toán VNPay Sandbox

Hai nhánh có thể đến theo thứ tự khác nhau. Trang quay về có thể vẫn hiển thị chờ xử lý. Sơ đồ mô tả đường IPN cho đơn mua sẵn, không bao gồm đối soát chủ động.

![Thanh toán VNPay Sandbox](sequence/svg/05_VNPay.svg)

Nguồn đối chiếu trong [payments.js](../../backend/src/services/payments.js).

<a id="sd6"></a>

## 6. Đặt làm theo yêu cầu

Luồng gửi yêu cầu mới trên web cần M4_CUSTOM_ORDERS_ONLINE=1. Khi tắt, khách liên hệ qua Zalo. Xem [Use Case đặt làm](UseCase.md).

Chấp nhận báo giá tạo đơn chờ cọc. Nhân viên chỉ bắt đầu làm khi đơn đã vào hàng chờ và đủ cọc.

![Đặt làm theo yêu cầu](sequence/svg/06_Dat_lam.svg)

Nguồn đối chiếu trong [custom.js](../../backend/src/services/custom.js).

<a id="sd7"></a>

## 7. Đánh giá đơn đã giao

Luồng này dành cho khách đăng nhập. Bộ nguyên liệu nhận một đánh giá chung. Bình luận có thể để trống.

![Đánh giá đơn đã giao](sequence/svg/07_Danh_gia.svg)

Nguồn đối chiếu trong [reviews.js](../../backend/src/routes/reviews.js).

<a id="sd8"></a>

## 8. Khách hủy đơn mua sẵn và xử lý hoàn tiền

Hủy đơn và hoàn tiền là hai bước riêng. Ghi yêu cầu hoàn chưa có nghĩa khách đã nhận tiền. Sơ đồ rút gọn lớp giao diện và API ở bước xử lý của nhân viên.

![Khách hủy đơn mua sẵn và xử lý hoàn tiền](sequence/svg/08_Huy_hoan.svg)

Nguồn đối chiếu trong [fulfillment.js](../../backend/src/services/fulfillment.js) và [refunds.js](../../backend/src/services/refunds.js).

<a id="sd9"></a>

## 9. Thêm sản phẩm

Sản phẩm và biến thể mặc định được tạo trong cùng giao dịch. Nếu giá hoặc tồn ban đầu không hợp lệ, việc thêm sản phẩm cũng bị hủy.

![Thêm sản phẩm](sequence/svg/09_Them_san_pham.svg)

Nguồn đối chiếu gồm [giao diện quản trị](../../frontend/js/pages/admin.js), [bộ điều khiển](../../backend/src/controllers/admin.controller.js) và [dịch vụ quản trị](../../backend/src/services/admin.js).

<a id="sd10"></a>

## 10. Cập nhật sản phẩm

Màn hình sửa gửi thông tin sản phẩm mà không gửi giá và tồn ban đầu. Giá và tồn thuộc biến thể. Backend dùng chung câu lệnh thêm hoặc cập nhật theo mã, nên mã không còn trong bảng có thể tạo dòng mới.

![Cập nhật sản phẩm](sequence/svg/10_Sua_san_pham.svg)

Nguồn đối chiếu gồm [giao diện quản trị](../../frontend/js/pages/admin.js), [bộ điều khiển](../../backend/src/controllers/admin.controller.js) và [dịch vụ quản trị](../../backend/src/services/admin.js).

<a id="sd11"></a>

## 11. Xóa sản phẩm

Nếu biến thể đã được dùng trong yêu cầu đặt làm hoặc ràng buộc dữ liệu ngăn xóa, hệ thống ngừng bán và đánh dấu đã xóa để bảo toàn lịch sử. Các lỗi khác làm hủy giao dịch.

![Xóa sản phẩm](sequence/svg/11_Xoa_san_pham.svg)

Nguồn đối chiếu gồm [giao diện quản trị](../../frontend/js/pages/admin.js), [bộ điều khiển](../../backend/src/controllers/admin.controller.js) và [dịch vụ quản trị](../../backend/src/services/admin.js).

<a id="sd12"></a>

## 12. Quản lý giỏ hàng

Giỏ được lưu trên trình duyệt. Kiểm tra tồn tại đây dùng dữ liệu hiện có và chưa giữ hàng trong PostgreSQL.

[![Quản lý giỏ hàng](sequence/svg/12_Gio_hang.svg)](sequence/svg/12_Gio_hang.svg)

Đối chiếu [frontend/js/services/cart.js](../../frontend/js/services/cart.js).

<a id="sd13"></a>

## 13. Áp dụng mã giảm giá

Mức tối thiểu áp dụng cho tiền hàng sau khuyến mãi sản phẩm. Tổng ưu đãi không được vượt 50% giá gốc. Mã được kiểm tra lại ở bước tạo đơn SD01.

[![Áp dụng mã giảm giá](sequence/svg/13_Voucher.svg)](sequence/svg/13_Voucher.svg)

Đối chiếu [backend/src/services/pricing.js](../../backend/src/services/pricing.js) và [backend/src/services/orders.js](../../backend/src/services/orders.js).

<a id="sd14"></a>

## 14. Nhập kho theo biến thể

Giao diện gửi số tồn mới và cả số tồn đã đọc. Nếu người khác vừa thay đổi tồn, cần tải lại trước khi nhập tiếp.

[![Nhập kho theo biến thể](sequence/svg/14_Nhap_kho.svg)](sequence/svg/14_Nhap_kho.svg)

Đối chiếu [backend/src/services/admin.js](../../backend/src/services/admin.js) và [frontend/js/pages/admin.js](../../frontend/js/pages/admin.js).

<a id="sd15"></a>

## 15. Giữ hàng và xuất kho

Giữ hàng được tính từ các dòng đơn chưa xuất. Chỉ đơn chờ còn hạn hoặc đơn đã xác nhận, đang chuẩn bị mới làm giảm lượng khả dụng. Xuất kho là bước ghi giảm tồn vật lý.

[![Giữ hàng và xuất kho](sequence/svg/15_Giu_xuat_kho.svg)](sequence/svg/15_Giu_xuat_kho.svg)

Đối chiếu [backend/src/services/inventory.js](../../backend/src/services/inventory.js) và [backend/src/services/fulfillment.js](../../backend/src/services/fulfillment.js).

<a id="sd16"></a>

## 16. Hoàn kho sau khi nhận lại hàng

Hủy đơn hoặc giao thất bại chưa tự động cộng tồn. Cần xác nhận đã kiểm hàng, đơn từng xuất và chưa hoàn kho. Trạng thái đơn được giữ nguyên.

[![Hoàn kho sau khi nhận lại hàng](sequence/svg/16_Hoan_kho.svg)](sequence/svg/16_Hoan_kho.svg)

Đối chiếu [backend/src/services/fulfillment.js](../../backend/src/services/fulfillment.js).

<a id="sd17"></a>

## 17. Cấp hoặc đổi quyền nhân viên

Áp dụng cho tài khoản thật đã đăng ký, kể cả khi chưa mua hàng. Tài khoản mẫu chỉ đổi quyền tạm trong phiên trình bày.

[![Cấp hoặc đổi quyền nhân viên](sequence/svg/17_Cap_quyen.svg)](sequence/svg/17_Cap_quyen.svg)

Đối chiếu [backend/src/services/admin.js](../../backend/src/services/admin.js) và [backend/src/routes/orders.js](../../backend/src/routes/orders.js).

<a id="sd18"></a>

## 18. Thu hồi quyền nhân viên

Thu hồi quyền quản trị vẫn cho phép mua hàng nếu tài khoản còn hoạt động. Khóa tài khoản xóa các phiên đăng nhập trong cơ sở dữ liệu.

[![Thu hồi quyền nhân viên](sequence/svg/18_Thu_hoi_quyen.svg)](sequence/svg/18_Thu_hoi_quyen.svg)

Đối chiếu [backend/src/routes/orders.js](../../backend/src/routes/orders.js) và [backend/src/services/admin.js](../../backend/src/services/admin.js).

<a id="sd19"></a>

## 19. Giá vốn và lợi nhuận trên Dashboard

Theo ngày hoàn thành tại Việt Nam, dùng ngày tạo nếu thiếu sự kiện. Doanh thu là tổng tiền đã thu của đơn hoàn thành. Chi phí chỉ gồm khoản đã chi và chưa hủy. Lợi nhuận tạm tính loại phần doanh thu của đơn chưa xác định được giá vốn.

[![Giá vốn và lợi nhuận trên Dashboard](sequence/svg/19_Gia_von_loi_nhuan.svg)](sequence/svg/19_Gia_von_loi_nhuan.svg)

Đối chiếu [frontend/js/pages/studio.js](../../frontend/js/pages/studio.js) và [backend/src/services/admin.js](../../backend/src/services/admin.js).

<a id="sd20"></a>

## 20. Tùy chỉnh bộ quà theo ngân sách

Khách có thể sửa bản nháp nhiều lần. Chạm hoặc vượt ngân sách tối đa cần xác nhận. Thêm bộ quà chưa tạo đơn hay giữ kho.

[![Tùy chỉnh bộ quà theo ngân sách](sequence/svg/20_Tuy_chinh_bo_qua.svg)](sequence/svg/20_Tuy_chinh_bo_qua.svg)

Đối chiếu [frontend/js/pages/gift-builder.js](../../frontend/js/pages/gift-builder.js) và [frontend/js/services/cart.js](../../frontend/js/services/cart.js).

<a id="sd21"></a>

## 21 · Tạo mã giảm giá

Mức giảm theo phần trăm tối đa 100%. Mã trùng sẽ cập nhật bản ghi hiện có.

[![Tạo mã giảm giá](sequence/svg/21_Tao_voucher.svg)](sequence/svg/21_Tao_voucher.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)

<a id="sd22"></a>

## 22 · Cập nhật và tạm dừng mã giảm giá

Giữ nguyên mã khi sửa. Nếu nhập mã khác chưa tồn tại, dịch vụ sẽ tạo bản ghi mới.

[![Cập nhật và tạm dừng mã giảm giá](sequence/svg/22_Sua_voucher.svg)](sequence/svg/22_Sua_voucher.svg)

[Đối chiếu mã nguồn](../../backend/src/services/admin.js)

<a id="sd23"></a>

## 23 · Xử lý đơn đặt làm sau khi duyệt

Sau khi đủ cọc, đơn vào hàng chờ. Mỗi lần cập nhật là một giao dịch riêng. Đơn đặt làm có quy tắc giao lại riêng.

[![Xử lý đơn đặt làm sau khi duyệt](sequence/svg/23_Tien_do_dat_lam.svg)](sequence/svg/23_Tien_do_dat_lam.svg)

[Đối chiếu mã nguồn](../../backend/src/services/custom.js)

<a id="sd24"></a>

## 24 · Giao thất bại và giao lại đơn mua sẵn

Thời gian đồng ý không được ở tương lai và cách hiện tại tối đa 24 giờ. Phí giao lại là số nguyên từ 0 đến 1.000.000 đồng.

[![Giao thất bại và giao lại đơn mua sẵn](sequence/svg/24_Giao_lai.svg)](sequence/svg/24_Giao_lai.svg)

[Đối chiếu mã nguồn](../../backend/src/services/fulfillment.js)

<a id="sd25"></a>

## 25 · Hủy đơn mua sẵn từ quản trị

Cho phép hủy khi chờ thanh toán, chờ xác nhận, đã xác nhận, đang chuẩn bị hoặc giao thất bại. Hoàn kho phải kiểm hàng riêng theo SD16.

[![Hủy đơn mua sẵn từ quản trị](sequence/svg/25_Huy_don_quan_tri.svg)](sequence/svg/25_Huy_don_quan_tri.svg)

[Đối chiếu mã nguồn](../../backend/src/services/fulfillment.js)
