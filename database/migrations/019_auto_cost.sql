-- Reference prices in VND. Preserve any existing recipes and manual costs.
INSERT INTO studio_materials(product_id,material,quantity,unit,price)
SELECT l.* FROM jsonb_to_recordset($recipes$
[{"product_id":"GQ-001","material":"[Ước tính] Hộp kraft","quantity":"1.00","unit":"cái","price":8000},
{"product_id":"GQ-002","material":"[Ước tính] Hộp màu kem","quantity":"1.00","unit":"cái","price":12000},
{"product_id":"GQ-003","material":"[Ước tính] Nơ hồng","quantity":"1.00","unit":"cái","price":2200},
{"product_id":"GQ-004","material":"[Ước tính] Nơ kem","quantity":"1.00","unit":"cái","price":2200},
{"product_id":"GQ-005","material":"[Ước tính] Thiệp trơn","quantity":"1.00","unit":"cái","price":2000},
{"product_id":"GQ-006","material":"[Ước tính] Thiệp chúc mừng","quantity":"1.00","unit":"cái","price":3000},
{"product_id":"HL-001","material":"[Ước tính] Bông nhồi polyester","quantity":"5.00","unit":"g","price":100},
{"product_id":"HL-001","material":"[Ước tính] Cành kẽm bọc sẵn","quantity":"1.00","unit":"cành","price":1800},
{"product_id":"HL-001","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"5.00","unit":"g","price":200},
{"product_id":"HL-001","material":"[Ước tính] Len Milk Cotton hồng pastel","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-002","material":"[Ước tính] Ruy băng thắt nơ","quantity":"1.00","unit":"phần","price":1000},
{"product_id":"HL-002","material":"[Ước tính] Giấy gói bó hoa","quantity":"1.00","unit":"tờ","price":2500},
{"product_id":"HL-002","material":"[Ước tính] Bông nhồi polyester","quantity":"15.00","unit":"g","price":100},
{"product_id":"HL-002","material":"[Ước tính] Cành kẽm bọc sẵn","quantity":"3.00","unit":"cành","price":1800},
{"product_id":"HL-002","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-002","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-002","material":"[Ước tính] Len Milk Cotton tím nhạt","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-002","material":"[Ước tính] Len Milk Cotton hồng pastel","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-003","material":"[Ước tính] Cành kẽm bọc sẵn","quantity":"1.00","unit":"cành","price":1800},
{"product_id":"HL-003","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"10.00","unit":"g","price":200},
{"product_id":"HL-003","material":"[Ước tính] Len Milk Cotton nâu nhạt","quantity":"10.00","unit":"g","price":200},
{"product_id":"HL-003","material":"[Ước tính] Len Milk Cotton vàng nghệ","quantity":"15.00","unit":"g","price":200},
{"product_id":"HL-004","material":"[Ước tính] Cành kẽm bọc sẵn","quantity":"1.00","unit":"cành","price":1800},
{"product_id":"HL-004","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"5.00","unit":"g","price":200},
{"product_id":"HL-004","material":"[Ước tính] Len Milk Cotton tím nhạt","quantity":"10.00","unit":"g","price":200},
{"product_id":"KC-001","material":"[Ước tính] Chỉ thêu đen","quantity":"0.40","unit":"m","price":600},
{"product_id":"KC-001","material":"[Ước tính] Bông nhồi polyester","quantity":"5.00","unit":"g","price":100},
{"product_id":"KC-001","material":"[Ước tính] Khoen móc khóa kèm xích","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"KC-001","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"5.00","unit":"g","price":200},
{"product_id":"KC-001","material":"[Ước tính] Len Milk Cotton nâu nhạt","quantity":"15.00","unit":"g","price":200},
{"product_id":"KC-002","material":"[Ước tính] Khoen móc khóa kèm xích","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"KC-002","material":"[Ước tính] Len Milk Cotton vàng nhạt","quantity":"5.00","unit":"g","price":200},
{"product_id":"KC-002","material":"[Ước tính] Len Milk Cotton trắng","quantity":"10.00","unit":"g","price":200},
{"product_id":"KC-003","material":"[Ước tính] Bông nhồi polyester","quantity":"3.00","unit":"g","price":100},
{"product_id":"KC-003","material":"[Ước tính] Khoen móc khóa kèm xích","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"KC-003","material":"[Ước tính] Len Milk Cotton trắng","quantity":"5.00","unit":"g","price":200},
{"product_id":"KC-003","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"5.00","unit":"g","price":200},
{"product_id":"KC-003","material":"[Ước tính] Len Milk Cotton đỏ dâu","quantity":"10.00","unit":"g","price":200},
{"product_id":"KC-004","material":"[Ước tính] Chỉ thêu đen","quantity":"0.40","unit":"m","price":600},
{"product_id":"KC-004","material":"[Ước tính] Bông nhồi polyester","quantity":"5.00","unit":"g","price":100},
{"product_id":"KC-004","material":"[Ước tính] Khoen móc khóa kèm xích","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"KC-004","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"5.00","unit":"g","price":200},
{"product_id":"KC-004","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"15.00","unit":"g","price":200},
{"product_id":"PK-001","material":"[Ước tính] Thun làm scrunchie","quantity":"1.00","unit":"cái","price":1200},
{"product_id":"PK-001","material":"[Ước tính] Len Milk Cotton hồng pastel","quantity":"20.00","unit":"g","price":200},
{"product_id":"PK-002","material":"[Ước tính] Phôi kẹp tóc có lỗ khâu","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"PK-002","material":"[Ước tính] Len Milk Cotton vàng nhạt","quantity":"5.00","unit":"g","price":200},
{"product_id":"PK-002","material":"[Ước tính] Len Milk Cotton trắng","quantity":"5.00","unit":"g","price":200},
{"product_id":"PK-003","material":"[Ước tính] Len Milk Cotton tím nhạt","quantity":"10.00","unit":"g","price":200},
{"product_id":"PK-003","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"40.00","unit":"g","price":200},
{"product_id":"TL-001","material":"[Ước tính] Chỉ thêu đen","quantity":"1.00","unit":"m","price":600},
{"product_id":"TL-001","material":"[Ước tính] Bông nhồi polyester","quantity":"20.00","unit":"g","price":100},
{"product_id":"TL-001","material":"[Ước tính] Len Milk Cotton hồng pastel","quantity":"15.00","unit":"g","price":200},
{"product_id":"TL-001","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"60.00","unit":"g","price":200},
{"product_id":"TL-002","material":"[Ước tính] Chỉ thêu đen","quantity":"0.80","unit":"m","price":600},
{"product_id":"TL-002","material":"[Ước tính] Bông nhồi polyester","quantity":"20.00","unit":"g","price":100},
{"product_id":"TL-002","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"15.00","unit":"g","price":200},
{"product_id":"TL-002","material":"[Ước tính] Len Milk Cotton vàng nhạt","quantity":"50.00","unit":"g","price":200},
{"product_id":"TL-003","material":"[Ước tính] Chỉ thêu đen","quantity":"0.60","unit":"m","price":600},
{"product_id":"TL-003","material":"[Ước tính] Bông nhồi polyester","quantity":"18.00","unit":"g","price":100},
{"product_id":"TL-003","material":"[Ước tính] Len Milk Cotton cam","quantity":"10.00","unit":"g","price":200},
{"product_id":"TL-003","material":"[Ước tính] Len Milk Cotton vàng nhạt","quantity":"45.00","unit":"g","price":200},
{"product_id":"TL-004","material":"[Ước tính] Chỉ thêu đen","quantity":"0.50","unit":"m","price":600},
{"product_id":"TL-004","material":"[Ước tính] Bông nhồi polyester","quantity":"10.00","unit":"g","price":100},
{"product_id":"TL-004","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"5.00","unit":"g","price":200},
{"product_id":"TL-004","material":"[Ước tính] Len Milk Cotton tím nhạt","quantity":"30.00","unit":"g","price":200},
{"product_id":"VT-001","material":"[Ước tính] Len Milk Cotton màu kem","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-002","material":"[Ước tính] Len Milk Cotton hồng pastel","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-003","material":"[Ước tính] Bông nhồi polyester","quantity":"25.00","unit":"g","price":100},
{"product_id":"VT-004","material":"[Ước tính] Chỉ thêu đen","quantity":"2.00","unit":"m","price":600},
{"product_id":"VT-005","material":"[Ước tính] Kim móc 2,5 mm","quantity":"1.00","unit":"cây","price":8500},
{"product_id":"VT-006","material":"[Ước tính] Kim khâu len đầu tù","quantity":"1.00","unit":"cây","price":2000},
{"product_id":"VT-007","material":"[Ước tính] Móc đánh dấu mũi","quantity":"2.00","unit":"cái","price":600},
{"product_id":"VT-008","material":"[Ước tính] Len Milk Cotton nâu nhạt","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-009","material":"[Ước tính] Len Milk Cotton trắng","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-010","material":"[Ước tính] Len Milk Cotton vàng nhạt","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-011","material":"[Ước tính] Len Milk Cotton xanh lá","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-012","material":"[Ước tính] Len Milk Cotton tím nhạt","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-013","material":"[Ước tính] Len Milk Cotton đỏ dâu","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-014","material":"[Ước tính] Len Milk Cotton cam","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-015","material":"[Ước tính] Len Milk Cotton vàng nghệ","quantity":"5.00","unit":"g","price":200},
{"product_id":"VT-016","material":"[Ước tính] Khoen móc khóa kèm xích","quantity":"1.00","unit":"cái","price":1800},
{"product_id":"VT-017","material":"[Ước tính] Cành kẽm bọc sẵn","quantity":"1.00","unit":"cành","price":1800},
{"product_id":"VT-018","material":"[Ước tính] Giấy gói bó hoa","quantity":"1.00","unit":"tờ","price":2500},
{"product_id":"VT-019","material":"[Ước tính] Ruy băng thắt nơ","quantity":"1.00","unit":"phần","price":1000},
{"product_id":"VT-020","material":"[Ước tính] Thun làm scrunchie","quantity":"1.00","unit":"cái","price":1200},
{"product_id":"VT-021","material":"[Ước tính] Phôi kẹp tóc có lỗ khâu","quantity":"1.00","unit":"cái","price":1800}]
$recipes$) l(product_id text,material text,quantity numeric,unit text,price integer)
JOIN products p ON p.id=l.product_id
WHERE NOT EXISTS(SELECT FROM studio_materials m WHERE m.product_id=l.product_id)
ON CONFLICT DO NOTHING;

ALTER TABLE cod_orders ADD COLUMN estimated_cost integer CHECK(estimated_cost>=0);
ALTER TABLE custom_orders ADD COLUMN estimated_cost integer CHECK(estimated_cost>=0);

CREATE FUNCTION save_recipe_cost() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.status='completed' AND NEW.cost_amount IS NULL AND NEW.estimated_cost IS NULL THEN
   IF TG_TABLE_NAME='cod_orders' THEN
     SELECT CASE WHEN count(*)=count(c.amount) THEN round(sum(i.quantity*c.amount*
       coalesce(substring(v.id from '-ROLL-([0-9]+)$')::numeric/5,1))) END INTO NEW.estimated_cost
     FROM cod_order_items i JOIN product_variants v ON v.id=i.variant_id
     LEFT JOIN LATERAL (SELECT sum(price*quantity) amount FROM studio_materials WHERE product_id=v.product_id) c ON true
     WHERE i.order_id=NEW.id;
   ELSE
     -- Bespoke pieces without a reference variant: 50 g yarn and 25 g filling.
     SELECT round(r.quantity*coalesce((SELECT sum(price*quantity) FROM studio_materials WHERE product_id=v.product_id),50*200+25*100))
     INTO NEW.estimated_cost FROM custom_requests r
     LEFT JOIN product_variants v ON v.id=r.details->'variant'->>'id' WHERE r.id=NEW.request_id;
   END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER recipe_cost BEFORE INSERT OR UPDATE OF status ON cod_orders FOR EACH ROW EXECUTE FUNCTION save_recipe_cost();
CREATE TRIGGER recipe_cost BEFORE INSERT OR UPDATE OF status ON custom_orders FOR EACH ROW EXECUTE FUNCTION save_recipe_cost();
UPDATE cod_orders SET status=status WHERE status='completed' AND cost_amount IS NULL;
UPDATE custom_orders SET status=status WHERE status='completed' AND cost_amount IS NULL;
