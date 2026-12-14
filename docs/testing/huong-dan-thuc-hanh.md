# Bài thực hành cá nhân cho cả 7 thành viên

Mỗi người tự thực hiện toàn bộ bài trên máy mình. Dùng database thực hành, email thử và dữ liệu giả. Không trình chiếu mật khẩu, không sửa Neon. Bạn cùng nhóm chọn ngẫu nhiên một bài rồi yêu cầu giải thích kết quả.

## 1 · Chạy ứng dụng và giải thích môi trường

- Làm theo [hướng dẫn từ GitHub](../deployment/local.md). Chỉ cho người hỏi hai file package.json. File gốc điều phối npm, backend khai báo thư viện và gọi node server.js. Control+C dừng tiến trình trong Terminal, Control+S lưu file đang sửa.
- Mở /health/db và pgAdmin, đối chiếu `SELECT current_database(), inet_server_port()`. Giải thích tại sao đóng pgAdmin mà web vẫn hoạt động.
- Thử tìm KC-001. Mở F12 → Network → Fetch/XHR → products → Response. Chỉ ra tên và giá biến thể. Lần theo [các file xử lý](../architecture/system-architecture.md).

## 2 · Demo mua hàng và quản trị

1. Đăng ký, đăng xuất và đăng nhập lại. Mở menu Sản phẩm → Vật tư và dụng cụ → Dụng cụ. Về Thành phẩm, mở KC-001 và xem ba gợi ý khi đủ hàng.
2. Thêm vào giỏ, tải lại trang, tăng giảm số lượng và xóa. Thêm lại, chọn COD, điền thông tin nhận hàng thử và ghi mã đơn.
3. Mở /admin.html trong cửa sổ riêng, nhập mật khẩu quản trị local. Tìm đơn và cập nhật trạng thái. Chỉ xác nhận thu tiền trên đơn giả. Về tài khoản khách để kiểm tra.
4. Trong pgAdmin, mở Query Tool chạy lần lượt từng truy vấn bằng cách bôi đen rồi nhấn F5.

```sql
SELECT code, status, payment_status FROM cod_orders ORDER BY id DESC LIMIT 5;
SELECT o.code, i.variant_id, i.quantity, i.unit_price
FROM cod_orders o JOIN cod_order_items i ON i.order_id = o.id
ORDER BY o.id DESC LIMIT 10;
```

5. Trong Admin tạo danh mục thử `tap-demo`, sửa tên, xóa khi chưa có sản phẩm. Thử tạo sản phẩm `ZZ-123` trong danh mục móc khóa, dùng `images/product-1.webp`, thứ tự 211. Thêm biến thể `ZZ-123-DEFAULT`, giá 15000, tồn 3 và bật bán. Sửa tên rồi kiểm tra /api/products/ZZ-123. Gỡ sản phẩm thử và kiểm tra mã trả về 404.

## 3 · Chỉnh giao diện và database

- Sửa tiêu đề trong `frontend/pages/products.html`. Tại `frontend/css/pages/catalog.css` thử thêm `#products-title { color: #71334b; font-family: Georgia, serif; }`. Lưu, tải lại và xem Computed trong F12. Hoàn tác phần thử sau khi trình bày.
- Tại database thực hành riêng, tạo migration số kế tiếp, ví dụ `database/migrations/010_practice_note.sql` nếu 010 còn trống. Nội dung là `ALTER TABLE products ADD COLUMN practice_note text;`. Chạy `npm run db:migrate`. Trong pgAdmin mở products → Columns → Refresh.
- Tập sửa trên đúng một dòng dữ liệu thử trong Query Tool. Chạy cả khối để hoàn tác sau khi xem.

```sql
BEGIN;
UPDATE products SET practice_note = 'Mẫu thực hành' WHERE id = 'KC-001';
SELECT id, practice_note FROM products WHERE id = 'KC-001';
ROLLBACK;
```

Cột trong database chưa tự xuất hiện trên web. Muốn hiển thị, thêm trường vào SELECT của `backend/src/repositories/product.repository.js`, kiểm tra JSON, cập nhật ánh xạ trong frontend/js/api và hiển thị bằng textContent trên trang tương ứng. Khởi động lại backend và kiểm tra Network. Giữ file migration đã chạy cùng database thực hành, không gửi bài thử vào nhánh chung.

## 4 · Git và xử lý code mới

Dùng bản clone. Bắt đầu khi git status sạch, thay main bằng nhánh nền của nhóm nếu khác.

```sh
git switch main
git pull --ff-only origin main
git switch -c practice/ten-ban
```

Sau khi sửa một nội dung được giao và lưu lại, xem thay đổi trước khi gửi.

```sh
git status
git diff
git add frontend/pages/products.html
git diff --cached
git commit -m "Cập nhật tiêu đề trang sản phẩm"
git push -u origin practice/ten-ban
```

Chỉ push lên nhánh của mình khi nhóm cho phép. Tạo pull request và nhờ bạn khác kiểm tra. Trong GitHub Desktop có thể dùng Current Branch, Changes, Commit và Push origin.

Nếu bạn khác vừa push main trong lúc mình làm, lưu thay đổi bằng commit riêng, ở lại nhánh đang làm rồi chạy `git fetch origin` và `git merge origin/main`. Khi xung đột, mở Merge Editor, đọc cả hai bên, giữ logic mới ở đúng đường dẫn mới. Kiểm tra cả file bị đổi tên. Lưu, git add từng file đã xử lý, git status rồi git commit. Chạy lại npm install nếu phụ thuộc đổi, db:status, check và test. Không push file .env.

## 5 · Tự trả lời trước khi kết thúc

- Vì sao web mở được nhưng danh sách sản phẩm lỗi? HTML có thể tải dù API gặp lỗi bảng hoặc kết nối. Xem Network, log, /health/db và db:status.
- Vì sao hai máy khác nhau có dữ liệu khác nhau? Database và file .env thuộc từng máy. Git chia sẻ code và SQL, không tự sao chép các dòng dữ liệu.
- Vì sao giỏ còn sau tải lại? Xem Application → Local Storage và `frontend/js/utils/storage.js`. Đơn đã đặt mới có bản ghi tương ứng trong PostgreSQL.
- Khi nào dùng Render và Neon? Dùng cho môi trường online chung. Buổi thực hành dùng Local.
