# Quan hệ dữ liệu chính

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

Ví dụ, products.id là khóa chính. product_variants.product_id tham chiếu products.id. Mỗi dòng bán gắn với một biến thể, có đơn giá và số lượng tại thời điểm đặt. Giỏ chưa đặt dùng localStorage. schema_migrations quản lý phiên bản SQL.

Để xem toàn bộ khóa ngoại thực tế, chạy trong Query Tool.

```sql
SELECT conrelid::regclass AS bang, pg_get_constraintdef(oid) AS lien_ket
FROM pg_constraint
WHERE contype = 'f' AND connamespace = 'public'::regnamespace
ORDER BY 1, 2;
```
