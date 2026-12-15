-- Recover exact default material sets in legacy mixed carts only. Keep retail rolls and existing reviews separate.
WITH recipes AS (
 SELECT * FROM jsonb_to_recordset($kits$[{"id":"KC-001","parts":{"VT-008-DEFAULT":3,"VT-001-DEFAULT":2,"VT-016-DEFAULT":1,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"KC-002","parts":{"VT-009-DEFAULT":2,"VT-010-DEFAULT":2,"VT-016-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"KC-003","parts":{"VT-013-DEFAULT":2,"VT-011-DEFAULT":2,"VT-009-DEFAULT":2,"VT-016-DEFAULT":1,"VT-003-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"KC-004","parts":{"VT-011-DEFAULT":3,"VT-001-DEFAULT":2,"VT-016-DEFAULT":1,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"TL-001","parts":{"VT-001-DEFAULT":12,"VT-002-DEFAULT":3,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"TL-002","parts":{"VT-010-DEFAULT":10,"VT-001-DEFAULT":3,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"TL-003","parts":{"VT-010-DEFAULT":9,"VT-014-DEFAULT":2,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"TL-004","parts":{"VT-012-DEFAULT":6,"VT-001-DEFAULT":2,"VT-003-DEFAULT":1,"VT-004-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1,"VT-007-DEFAULT":1}},{"id":"HL-001","parts":{"VT-002-DEFAULT":3,"VT-011-DEFAULT":2,"VT-017-DEFAULT":1,"VT-003-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"HL-002","parts":{"VT-002-DEFAULT":3,"VT-012-DEFAULT":3,"VT-001-DEFAULT":3,"VT-011-DEFAULT":3,"VT-017-DEFAULT":3,"VT-003-DEFAULT":1,"VT-018-DEFAULT":1,"VT-019-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"HL-003","parts":{"VT-015-DEFAULT":3,"VT-008-DEFAULT":2,"VT-011-DEFAULT":2,"VT-017-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"HL-004","parts":{"VT-012-DEFAULT":2,"VT-011-DEFAULT":2,"VT-017-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"PK-001","parts":{"VT-002-DEFAULT":4,"VT-020-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"PK-002","parts":{"VT-009-DEFAULT":2,"VT-010-DEFAULT":2,"VT-021-DEFAULT":1,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}},{"id":"PK-003","parts":{"VT-001-DEFAULT":8,"VT-012-DEFAULT":2,"VT-005-DEFAULT":1,"VT-006-DEFAULT":1}}]$kits$) AS k(id text,parts jsonb)
), orders AS (
 SELECT o.id,jsonb_object_agg(i.variant_id,i.quantity) parts FROM cod_orders o
 JOIN cod_order_items i ON i.order_id=o.id
 WHERE o.created_at < '2026-12-15 07:12:44+07' AND coalesce(jsonb_array_length(o.gift_sets),0)=0
 AND NOT EXISTS (SELECT FROM order_review_groups g WHERE g.order_id=o.id)
 AND i.variant_id LIKE 'VT-%-DEFAULT'
 AND NOT EXISTS (
   SELECT FROM product_reviews r JOIN product_variants v ON v.product_id=r.product_id
   JOIN cod_order_items a ON a.order_id=r.order_id AND a.variant_id=v.id
   WHERE r.order_id=o.id AND a.variant_id LIKE 'VT-%-DEFAULT'
 )
 GROUP BY o.id
), matches AS (
 SELECT o.id,min(k.id) product FROM orders o JOIN recipes k USING(parts)
 GROUP BY o.id HAVING count(*)=1
)
INSERT INTO order_review_groups(order_id,group_key,name,image,quantities)
SELECT m.id,'kit-'||p.id,'Bộ nguyên liệu DIY · '||p.name,p.image,o.parts
FROM matches m JOIN products p ON p.id=m.product JOIN orders o ON o.id=m.id;
