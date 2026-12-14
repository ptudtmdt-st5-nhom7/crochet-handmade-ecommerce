BEGIN;

-- Cho phép voucher chọn cả danh mục và sản phẩm.
DO $$
DECLARE item record;
BEGIN
  FOR item IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'shop_vouchers'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%category_id IS NULL%'
  LOOP
    EXECUTE format('ALTER TABLE shop_vouchers DROP CONSTRAINT %I', item.conname);
  END LOOP;
END $$;

COMMIT;
