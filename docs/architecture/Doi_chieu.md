# Đối chiếu nghiệp vụ Lenly Crochet

[Use Case](UseCase.md) · [Activity](Activity.md) · [Sequence](Sequence.md)

Dấu &#42; chỉ phần giao nhau giữa hai hình. Dấu — nghĩa là chưa có hình tương ứng trong bộ này. Mức bao phủ mô tả tài liệu, không đánh giá chức năng đang chạy.

## Theo sơ đồ tuần tự

| Sequence | Nghiệp vụ | Use Case | Activity |
|---|---|---|---|
| [SD01](Sequence.md#sd1) | Đặt hàng COD | UC11, UC12 | [AD04](Activity.md#ad04) |
| [SD02](Sequence.md#sd2) | Giao hàng COD và cập nhật Dashboard | UC33, UC34, UC45&#42; | [AD08](Activity.md#ad08)&#42;, [AD11](Activity.md#ad11)&#42; |
| [SD03](Sequence.md#sd3) | Đăng ký và đăng nhập | UC01, UC02 | [AD01](Activity.md#ad01), [AD02](Activity.md#ad02) |
| [SD04](Sequence.md#sd4) | Khôi phục mật khẩu qua email | UC03 | [AD03](Activity.md#ad03), [AD03B](Activity.md#ad03b) |
| [SD05](Sequence.md#sd5) | Thanh toán VNPay Sandbox | UC11&#42;, UC14 | [AD05](Activity.md#ad05) |
| [SD06](Sequence.md#sd6) | Đặt làm theo yêu cầu | UC23, UC25, UC26&#42;, UC29&#42;, UC30&#42; | [AD07](Activity.md#ad07)&#42; |
| [SD07](Sequence.md#sd7) | Đánh giá đơn đã giao | UC17, UC18 | [AD10](Activity.md#ad10) |
| [SD08](Sequence.md#sd8) | Khách hủy đơn mua sẵn và xử lý hoàn tiền | UC16, UC37 | [AD09](Activity.md#ad09) |
| [SD09](Sequence.md#sd9) | Thêm sản phẩm | UC38 | [AD13](Activity.md#ad13) |
| [SD10](Sequence.md#sd10) | Cập nhật sản phẩm | UC39 | [AD13](Activity.md#ad13) |
| [SD11](Sequence.md#sd11) | Xóa sản phẩm | UC40 | [AD13](Activity.md#ad13) |
| [SD12](Sequence.md#sd12) | Quản lý giỏ hàng | UC10 | [AD04](Activity.md#ad04)&#42;, [AD06](Activity.md#ad06)&#42; |
| [SD13](Sequence.md#sd13) | Áp dụng mã giảm giá | UC12&#42;, UC13 | [AD04](Activity.md#ad04)&#42; |
| [SD14](Sequence.md#sd14) | Nhập kho theo biến thể | UC42&#42; | [AD11](Activity.md#ad11) |
| [SD15](Sequence.md#sd15) | Giữ hàng và xuất kho | UC34&#42;, UC42&#42; | [AD08](Activity.md#ad08)&#42;, [AD11](Activity.md#ad11) |
| [SD16](Sequence.md#sd16) | Hoàn kho sau khi nhận lại hàng | UC35&#42;, UC42&#42; | [AD08](Activity.md#ad08)&#42;, [AD11](Activity.md#ad11) |
| [SD17](Sequence.md#sd17) | Cấp hoặc đổi quyền nhân viên | UC52 | [AD12](Activity.md#ad12) |
| [SD18](Sequence.md#sd18) | Thu hồi quyền nhân viên | UC52 | [AD12](Activity.md#ad12) |
| [SD19](Sequence.md#sd19) | Giá vốn và lợi nhuận trên Dashboard | UC45&#42;, UC49&#42; | [AD15](Activity.md#ad15) |
| [SD20](Sequence.md#sd20) | Tùy chỉnh bộ quà theo ngân sách | UC09, UC10&#42; | [AD06](Activity.md#ad06) |
| [SD21](Sequence.md#sd21) | Tạo mã giảm giá | UC46&#42; | [AD14](Activity.md#ad14) |
| [SD22](Sequence.md#sd22) | Cập nhật và tạm dừng mã giảm giá | UC46&#42; | [AD14](Activity.md#ad14) |
| [SD23](Sequence.md#sd23) | Xử lý đơn đặt làm sau khi duyệt | UC30 | [AD07B](Activity.md#ad07b) |
| [SD24](Sequence.md#sd24) | Giao thất bại và giao lại đơn mua sẵn | UC35 | [AD08](Activity.md#ad08) |
| [SD25](Sequence.md#sd25) | Hủy đơn mua sẵn từ quản trị | UC36 | [AD09](Activity.md#ad09) |

Trong 56 mục tiêu, 24 có sơ đồ tuần tự cho luồng chính, 6 được minh họa một phần và 26 chưa có sơ đồ tuần tự tương ứng.

## Theo mục tiêu của người dùng

Các đường dẫn tương đối dùng tiền tố `/api/order-flow/`. Mỗi dòng liệt kê điểm xử lý và bảng chính. Xem [đơn hàng và phân quyền](../../backend/src/routes/orders.js), [tài khoản và quản trị](../../backend/src/routes/store.js), [đánh giá](../../backend/src/routes/reviews.js) và [truy vấn quản trị](../../backend/src/services/admin.js).

| Mã | Nghiệp vụ | Activity | Sequence | API hoặc kênh | Bảng chính hoặc nơi lưu |
|---|---|---|---|---|---|
| UC01 | Đăng ký tài khoản | [AD01](Activity.md#ad01) | [SD03](Sequence.md#sd3) | `account/register` | `shop_accounts` |
| UC02 | Đăng nhập | [AD02](Activity.md#ad02) | [SD03](Sequence.md#sd3) | `account/login` | `shop_accounts`<br>`shop_sessions` |
| UC03 | Khôi phục mật khẩu | [AD03](Activity.md#ad03), [AD03B](Activity.md#ad03b) | [SD04](Sequence.md#sd4) | `account/forgot-password`<br>`account/reset-password` | `shop_accounts`<br>`shop_password_resets` |
| UC04 | Cập nhật hồ sơ và avatar | — | — | `account/profile` | `shop_accounts` |
| UC05 | Quản lý sổ địa chỉ | — | — | `account/addresses` | `shop_addresses` |
| UC06 | Đổi mật khẩu | — | — | `account/password` | `shop_accounts` |
| UC07 | Đăng xuất | — | — | `account/logout` | `shop_sessions` |
| UC08 | Tìm và xem sản phẩm | — | — | `/api/products` | `products`<br>`product_variants` |
| UC09 | Tùy chỉnh bộ quà | [AD06](Activity.md#ad06) | [SD20](Sequence.md#sd20) | `gift-sets` | `gift_sets`<br>`gift_set_variants` |
| UC10 | Quản lý giỏ hàng | [AD04](Activity.md#ad04)&#42;, [AD06](Activity.md#ad06)&#42; | [SD12](Sequence.md#sd12), [SD20](Sequence.md#sd20)&#42; | Giỏ trên trình duyệt | `localStorage` |
| UC11 | Đặt đơn mua sẵn | [AD04](Activity.md#ad04), [AD05](Activity.md#ad05)&#42; | [SD01](Sequence.md#sd1), [SD05](Sequence.md#sd5)&#42; | `cod/orders` | `cod_orders`<br>`cod_order_items` |
| UC12 | Xem báo giá đơn hàng | [AD04](Activity.md#ad04) | [SD01](Sequence.md#sd1), [SD13](Sequence.md#sd13)&#42; | `cod/quote` | `products`<br>`product_variants` |
| UC13 | Áp dụng mã giảm giá | [AD04](Activity.md#ad04)&#42; | [SD13](Sequence.md#sd13) | `cod/quote`<br>`cod/orders` | `shop_vouchers`<br>`cod_orders` |
| UC14 | Thanh toán qua VNPay | [AD05](Activity.md#ad05) | [SD05](Sequence.md#sd5) | `payments/start` | `shop_payments` |
| UC15 | Xem lịch sử và chi tiết đơn | — | — | `account/orders` | `cod_orders`<br>`cod_order_items` |
| UC16 | Hủy đơn của mình | [AD09](Activity.md#ad09) | [SD08](Sequence.md#sd8) | `account/orders/:code/cancel` | `cod_orders`<br>`cod_order_events` |
| UC17 | Đánh giá sản phẩm lẻ | [AD10](Activity.md#ad10) | [SD07](Sequence.md#sd7) | `products/:id/reviews` | `product_reviews` |
| UC18 | Đánh giá bộ nguyên liệu | [AD10](Activity.md#ad10) | [SD07](Sequence.md#sd7) | `account/orders/:code/review-groups/:id` | `order_review_groups` |
| UC19 | Tra cứu đơn vãng lai | — | — | `cod/lookup` | `cod_orders` |
| UC20 | Hủy đơn vãng lai | — | — | `cod/cancel` | `cod_orders`<br>`cod_order_events` |
| UC21 | Đánh giá đơn vãng lai | — | — | `products/:id/reviews` | `product_reviews` |
| UC22 | Liên hệ đặt làm qua Zalo | [AD07](Activity.md#ad07) | — | `Zalo` | Ngoài hệ thống |
| UC23 | Gửi yêu cầu trực tuyến | [AD07](Activity.md#ad07) | [SD06](Sequence.md#sd6) | `custom/requests` | `custom_requests`<br>`custom_attachments` |
| UC24 | Theo dõi và bổ sung yêu cầu | — | — | `custom/requests/:id`<br>`custom/requests/:id/revise` | `custom_requests`<br>`custom_events` |
| UC25 | Phản hồi báo giá | [AD07](Activity.md#ad07) | [SD06](Sequence.md#sd6) | `custom/requests/:id/decision` | `custom_quotes`<br>`custom_orders` |
| UC26 | Thanh toán tiền cọc | [AD07](Activity.md#ad07)&#42; | [SD06](Sequence.md#sd6)&#42; | `payments/start` | `shop_payments`<br>`custom_orders` |
| UC27 | Hủy yêu cầu đặt làm | — | — | `custom/requests/:id/cancel` | `custom_requests`<br>`custom_orders` |
| UC28 | Lập hồ sơ đặt làm | [AD07](Activity.md#ad07) | — | `admin/custom/new` | `custom_requests` |
| UC29 | Duyệt yêu cầu và báo giá | [AD07](Activity.md#ad07) | [SD06](Sequence.md#sd6)&#42; | `admin/custom/:id/review` | `custom_requests`<br>`custom_quotes` |
| UC30 | Cập nhật tiến độ đặt làm | [AD07B](Activity.md#ad07b) | [SD06](Sequence.md#sd6)&#42;, [SD23](Sequence.md#sd23) | `admin/custom/:id/progress` | `custom_orders`<br>`custom_events` |
| UC31 | Tạo đơn tại cửa hàng | — | — | `admin/orders/new` | `cod_orders`<br>`cod_order_items` |
| UC32 | Tra cứu và sửa đơn | — | — | `admin/orders`<br>`admin/orders/:code/recipient`<br>`admin/orders/:code/note` | `cod_orders` |
| UC33 | Xác nhận và chuẩn bị đơn | [AD08](Activity.md#ad08) | [SD02](Sequence.md#sd2) | `admin/orders/:code/confirm`<br>`admin/orders/:code/status` | `cod_orders`<br>`cod_order_events` |
| UC34 | Giao hàng và xác nhận thu tiền | [AD08](Activity.md#ad08), [AD11](Activity.md#ad11)&#42; | [SD02](Sequence.md#sd2), [SD15](Sequence.md#sd15)&#42; | `admin/orders/:code/status` | `cod_orders`<br>`product_variants` |
| UC35 | Xử lý giao thất bại | [AD08](Activity.md#ad08), [AD11](Activity.md#ad11)&#42; | [SD16](Sequence.md#sd16)&#42;, [SD24](Sequence.md#sd24) | `admin/orders/:code/status` | `cod_orders`<br>`cod_order_events` |
| UC36 | Hủy đơn từ quản trị | [AD09](Activity.md#ad09) | [SD25](Sequence.md#sd25) | `admin/orders/:code/status` | `cod_orders`<br>`shop_refunds` |
| UC37 | Xử lý hoàn tiền | [AD09](Activity.md#ad09) | [SD08](Sequence.md#sd8) | `admin/manage/refunds` | `shop_refunds` |
| UC38 | Thêm sản phẩm | [AD13](Activity.md#ad13) | [SD09](Sequence.md#sd9) | `admin/manage/products` | `products`<br>`product_variants` |
| UC39 | Cập nhật sản phẩm | [AD13](Activity.md#ad13) | [SD10](Sequence.md#sd10) | `admin/manage/products` | `products` |
| UC40 | Xóa sản phẩm | [AD13](Activity.md#ad13) | [SD11](Sequence.md#sd11) | `admin/manage/products/remove` | `products`<br>`product_variants` |
| UC41 | Quản lý danh mục | — | — | `admin/manage/categories` | `categories` |
| UC42 | Quản lý biến thể và tồn kho | [AD11](Activity.md#ad11)&#42; | [SD14](Sequence.md#sd14)&#42;, [SD15](Sequence.md#sd15)&#42;, [SD16](Sequence.md#sd16)&#42; | `admin/manage/variants` | `product_variants` |
| UC43 | Quản lý bộ quà | — | — | `admin/manage/gifts` | `gift_sets`<br>`gift_set_variants` |
| UC44 | Quản lý định mức nguyên liệu | — | — | `admin/manage/materials` | `studio_materials` |
| UC45 | Xem Dashboard | [AD15](Activity.md#ad15)&#42; | [SD02](Sequence.md#sd2)&#42;, [SD19](Sequence.md#sd19)&#42; | `admin/manage/dashboard` | `cod_orders`<br>`custom_orders`<br>`studio_expenses` |
| UC46 | Quản lý voucher và khuyến mãi | [AD14](Activity.md#ad14)&#42; | [SD21](Sequence.md#sd21)&#42;, [SD22](Sequence.md#sd22)&#42; | `admin/manage/vouchers`<br>`admin/manage/promotions` | `shop_vouchers`<br>`shop_promotions` |
| UC47 | Quản lý đánh giá | — | — | `admin/manage/reviews` | `product_reviews`<br>`order_review_groups` |
| UC48 | Quản lý phí giao hàng | — | — | `admin/manage/shipping`<br>`admin/manage/areaRates` | `shop_shipping_rates`<br>`studio_area_rates` |
| UC49 | Theo dõi giá vốn | [AD15](Activity.md#ad15)&#42; | [SD19](Sequence.md#sd19)&#42; | `admin/manage/costs` | `cod_orders`<br>`custom_orders`<br>`studio_materials` |
| UC50 | Quản lý chi phí và dòng tiền | — | — | `admin/manage/expenses`<br>`admin/manage/cash` | `studio_expenses`<br>`studio_cash` |
| UC51 | Quản lý khách hàng | — | — | `admin/manage/users`<br>`admin/manage/profiles` | `shop_accounts` |
| UC52 | Cấp, đổi và thu hồi quyền | [AD12](Activity.md#ad12) | [SD17](Sequence.md#sd17), [SD18](Sequence.md#sd18) | `admin/manage/users` | `shop_accounts`<br>`shop_sessions` |
| UC53 | Xem báo cáo chuyên sâu | — | — | `admin/manage/salesReport`<br>`admin/manage/buyerReport`<br>`admin/manage/stockReport` | `cod_orders`<br>`product_variants`<br>`shop_accounts` |
| UC54 | Cài đặt và xem nhật ký | — | — | `admin/manage/settings`<br>`admin/manage/history` | `studio_settings`<br>`shop_admin_events` |
| UC55 | Đăng nhập quản trị | — | — | `admin/login` | Map trên máy chủ |
| UC56 | Đăng xuất quản trị | — | — | `admin/logout` | Map trên máy chủ<br>`shop_sessions` |

## Các điểm cần phân biệt khi thuyết trình

- **Giữ và xuất kho.** SD15 chỉ cộng dòng chưa xuất. Đơn chờ thanh toán hoặc chờ xác nhận phải còn hạn. Đơn đã xác nhận hoặc đang chuẩn bị vẫn giữ hàng. SD16 yêu cầu kiểm hàng trước khi hoàn kho.
- **Giao lại.** SD24 kiểm tra thời điểm khách đồng ý trong 24 giờ, đúng một lần thất bại và chưa hoàn kho. Đơn đặt làm ở SD23 kiểm tra lịch sử giao lại riêng.
- **Hủy và hoàn.** SD25 có thể tạo yêu cầu hoàn tiền. SD08 mô tả xử lý khoản hoàn. Hoàn kho là thao tác riêng.
- **Ưu đãi.** SD21 và SD22 cùng lưu theo mã. SD13 kiểm tra khi mua. Phần quản lý khuyến mãi theo sản phẩm của UC46 chưa được vẽ riêng.
- **Tài chính.** AD15 và SD19 tập trung vào tính toán. Nhập định mức UC44, chốt giá vốn UC49 và nhập thu chi UC50 là thao tác riêng.
- **Phạm vi.** Bảng mô tả mã nguồn và sơ đồ. Chưa xác minh giao dịch thực trên Render hoặc Neon trong đợt rà soát này.
