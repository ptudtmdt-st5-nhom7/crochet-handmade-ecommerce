# Quan hệ dữ liệu chính

## Sơ đồ tóm tắt

[Phóng to sơ đồ tổng quan](erd/ERD_Lenly_Tong_Quan.png)

![Quan hệ giữa các bảng chính của Lenly Crochet](erd/ERD_Lenly_Tong_Quan.png)

<details>
<summary>Xem mã Mermaid của sơ đồ tổng quan</summary>

```mermaid
erDiagram
  categories ||--o{ products : contains
  products ||--o{ product_variants : offers
  products ||--o{ shop_promotions : discounts
  gift_sets ||--o{ gift_set_variants : groups
  product_variants ||--o{ gift_set_variants : includes
  shop_accounts ||--o{ shop_sessions : opens
  shop_accounts ||--o{ shop_addresses : saves
  shop_accounts o|--o{ cod_orders : places
  shop_vouchers o|--o{ cod_orders : applies
  cod_orders ||--o{ cod_order_items : contains
  product_variants ||--o{ cod_order_items : identifies
  cod_orders ||--o{ cod_order_events : records
  cod_orders ||--o{ product_reviews : permits
  products ||--o{ product_reviews : receives
  shop_accounts ||--o{ custom_requests : submits
  custom_requests ||--o{ custom_attachments : contains
  custom_requests ||--o{ custom_quotes : receives
  custom_quotes ||--o| custom_orders : accepts
  cod_orders o|--o{ shop_payments : pays
  custom_orders o|--o{ shop_payments : pays
  shop_payments o|--o| shop_refunds : refunds
```

</details>

## ERD xuất từ DBeaver

[Mở ảnh gốc để phóng to từng bảng (1281 × 2553 px)](erd/ERD_Lenly_Crochet.png)

![ERD của schema public trong crochet_dev, xuất từ DBeaver](erd/ERD_Lenly_Crochet.png)

**Vì sao DBeaver hiển thị 39 đối tượng?** Schema có 36 bảng và 3 view là `review_single_items`, `studio_orders` và `studio_days`. View cho phép đọc kết quả của một truy vấn đã định nghĩa sẵn. Ba view này không lưu thêm bản sao dữ liệu.

Để mở lại đúng sơ đồ, trong DBeaver chọn **PostgreSQL@localhost → Databases → crochet_dev → Schemas**, nhấp đúp vào **public** rồi chọn **Diagram**. Kiểm tra thanh công cụ hiển thị `public@crochet_dev`. Nếu thấy `public@Part3`, bạn đang xem một cơ sở dữ liệu khác.

Ví dụ, products.id là khóa chính. product_variants.product_id tham chiếu products.id. Mỗi dòng bán gắn với một biến thể, có đơn giá và số lượng tại thời điểm đặt. Giỏ chưa đặt dùng localStorage. schema_migrations quản lý phiên bản SQL.

Để xem toàn bộ khóa ngoại thực tế, chạy trong Query Tool.

```sql
SELECT conrelid::regclass AS bang, pg_get_constraintdef(oid) AS lien_ket
FROM pg_constraint
WHERE contype = 'f' AND connamespace = 'public'::regnamespace
ORDER BY 1, 2;
```

## Đối chiếu sơ đồ trong DBeaver

Bản kiểm tra ngày 15/12/2026 trên PostgreSQL local, cơ sở dữ liệu `crochet_dev`, schema `public` có **36 bảng và 33 ràng buộc khóa ngoại**. Sơ đồ Mermaid phía trên tóm tắt các quan hệ chính. Để xem toàn bộ, mở kết nối đúng cơ sở dữ liệu trong DBeaver, chọn **Schemas → public → Tables**, chọn tất cả bảng rồi mở **View Diagram**.

### Ba đường liên kết để thuyết trình

- **Khách mua hàng** — Từ `shop_accounts` đi qua `cod_orders` và `cod_order_items` đến `product_variants` rồi `products`. Một đơn có nhiều dòng hàng. Mỗi dòng giữ giá bán tại thời điểm đặt.
- **Khách đặt làm** — Theo `custom_requests` đến `custom_quotes` rồi `custom_orders`. Cặp `(request_id, quote_version)` tham chiếu `(request_id, version)` để xác định đúng phiên bản báo giá khách đã duyệt.
- **Thanh toán và hoàn tiền** — `shop_payments` liên kết với đơn mua sẵn hoặc đơn đặt làm. Từ `shop_refunds` có thể lần theo `payment_id` để đối chiếu giao dịch liên quan.

Khi đọc sơ đồ, mỗi đường nối biểu diễn một ràng buộc khóa ngoại. Một khóa ngoại ghép vẫn được tính là một ràng buộc. Các bảng như `studio_expenses` và `studio_cash` không có khóa ngoại trong bản kiểm tra này. Dữ liệu mẫu ghép tạm vào truy vấn báo cáo cũng không tạo thêm bảng trên ERD.
