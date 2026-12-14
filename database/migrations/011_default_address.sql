ALTER TABLE shop_addresses ADD COLUMN is_default boolean NOT NULL DEFAULT false;

-- Giữ địa chỉ đầu tiên mà checkout trước đây tự chọn.
UPDATE shop_addresses SET is_default = true
WHERE id IN (SELECT min(id) FROM shop_addresses GROUP BY account_id);

CREATE UNIQUE INDEX shop_addresses_one_default
    ON shop_addresses (account_id) WHERE is_default;
