ALTER TABLE shop_accounts ADD COLUMN studio_avatar smallint CHECK(studio_avatar BETWEEN 0 AND 7);
