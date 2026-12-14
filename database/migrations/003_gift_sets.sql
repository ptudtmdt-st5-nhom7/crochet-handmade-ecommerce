BEGIN;

CREATE TABLE gift_sets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL CHECK (btrim(name) <> ''),
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE gift_set_variants (
    gift_set_id TEXT NOT NULL REFERENCES gift_sets(id),
    variant_id TEXT NOT NULL REFERENCES product_variants(id),
    default_quantity INTEGER NOT NULL DEFAULT 0 CHECK (default_quantity BETWEEN 0 AND 99),
    PRIMARY KEY (gift_set_id, variant_id)
);


-- cod_order_items vẫn chứa nhu cầu gộp để dùng chung cơ chế giữ tồn M3.
-- Snapshot riêng giữ cấu hình và giá từng bộ mà đơn đã chốt.
ALTER TABLE cod_orders
    ADD COLUMN gift_sets JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(gift_sets) = 'array');

COMMIT;