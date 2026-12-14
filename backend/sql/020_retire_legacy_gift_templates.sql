BEGIN;

-- Bỏ ba mẫu demo cũ. Đơn đã đặt đọc tên và món quà từ cod_orders.gift_sets.
DELETE FROM gift_set_variants
WHERE gift_set_id IN ('GIFT-01', 'GIFT-02', 'GIFT-03');

DELETE FROM gift_sets
WHERE id IN ('GIFT-01', 'GIFT-02', 'GIFT-03');

COMMIT;
