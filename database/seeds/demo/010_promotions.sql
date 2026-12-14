-- Chỉ điều chỉnh các biến thể mẫu còn đúng giá gốc, không cộng dồn khi chạy lại.
UPDATE product_variants v SET price = p.base_price + 50000
FROM (VALUES ('TL-001',125000), ('TL-002',115000), ('HL-002',99000), ('TL-003',99000))
  AS p(product_id,base_price)
WHERE v.id = p.product_id || '-DEFAULT' AND v.price = p.base_price;

INSERT INTO shop_promotions (product_id, percent, combinable)
SELECT id, 10, true FROM products p
WHERE id IN ('TL-001', 'TL-002', 'HL-002', 'TL-003')
  AND NOT EXISTS (SELECT 1 FROM shop_promotions WHERE product_id = p.id);
