# PostgreSQL local

Chạy các lệnh ở gốc repo. `db:migrate` đọc migrations, `db:seed` đọc seeds/required, `db:demo` đọc seeds/demo. [Danh sách kiểm thử](../backend/tests/fixtures/legacy/scripts.json) giữ thứ tự 001–020, gồm 13 file cũ và 7 file giống hệt dùng chung với migrations và seeds. Khi cần sửa SQL dùng chung, giữ bản cũ cho kiểm thử và viết migration mới. Không chạy xen kẽ hai bộ. Mẫu quà cũ đã bỏ nên số demo có khoảng trống.

## Database mới

Tạo database thủ công và điền backend/.env. Chạy `npm run db:migrate`, `npm run db:seed` rồi `npm run db:demo` nếu cần dữ liệu mẫu. Dùng `npm run db:status` để xem lịch sử và `npm run check` để kiểm tra kết quả. Mỗi lệnh ghi dùng một giao dịch và khóa tư vấn. Nếu một file lỗi, cả nhóm thay đổi của lần chạy đó được hoàn tác.

## Database đã có dữ liệu

1. Không nạp lại toàn bộ SQL. Trong pgAdmin chọn đúng database → Backup → định dạng Custom. Thử Restore vào một database local trống khác và dùng bản sao đó để kiểm tra. Đổi PGDATABASE sang tên bản sao, giữ cấu hình gốc để phục hồi.
2. Chạy `npm run db:status`. Nếu đã quản lý bằng schema_migrations, chỉ áp dụng migration và seed nền mới. Nếu bảng dự án tồn tại nhưng chưa có lịch sử, lệnh migrate thông thường sẽ dừng.
3. Chỉ trên bản sao đã kiểm tra, `npm run db:migrate -- --adopt` đối chiếu cột và ràng buộc với các mốc cũ rồi ghi nhận mốc khớp và chạy phần còn thiếu. Đây không phải kiểm tra toàn bộ index, trigger hoặc dữ liệu. Nếu không khớp, dừng và so sánh schema. Không xóa bảng để ép chạy.
4. Nếu còn GIFT-01, GIFT-02, GIFT-03, lệnh giữ nguyên các mẫu này và tiếp tục. Cờ `--retire-gifts` xóa ba mẫu cùng các liên kết như SQL 020. Chỉ thêm cờ khi chủ dữ liệu đã xác nhận bỏ các mẫu đó. Không dùng cờ này khi chưa kiểm tra.
5. Chạy `npm run db:seed` rồi `npm run check`. So sánh đơn, giá và tồn kho với bản sao lưu. Với kho đã có hàng, bỏ qua db:demo. Cờ `--include-existing` của db:demo cho phép trộn mẫu, có thể đổi giá, ảnh và cấu hình sản phẩm. Chỉ dùng trên bản thực hành có thể bỏ.

## Khi phát triển

Thêm file mới theo mẫu `010_ten_thay_doi.sql`, dùng số tiếp theo còn trống ở cuối danh sách. Không thêm BEGIN/COMMIT ngoài cùng. Không sửa file đã có lịch sử. Bảng schema_migrations lưu tên tương đối và SHA-256 chuẩn hóa xuống dòng. Nếu checksum khác, xem lại nhánh và khôi phục file đã áp dụng trước khi viết migration thay thế. Không đưa thông tin đăng nhập vào seed.

### Máy đã có đủ mã mẫu nhưng thiếu lịch sử

Sau khi sao lưu, chạy `npm run db:demo -- --adopt-catalog` rồi `npm run db:status`. Chương trình dựng bộ chuẩn tạm để đối chiếu mã sản phẩm và liên kết biến thể. Nếu đủ, chương trình bổ sung vùng giao mẫu còn thiếu và ghi trạng thái tiếp nhận. Giá, ảnh, tồn và khuyến mãi hiện tại được giữ nguyên, kể cả khi khác dữ liệu minh họa. Trạng thái tiếp nhận không có nghĩa là đã chạy lại SQL mẫu.
