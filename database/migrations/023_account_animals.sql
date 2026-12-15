ALTER TABLE shop_accounts ALTER COLUMN studio_avatar SET DEFAULT floor(random()*8)::smallint;
UPDATE shop_accounts a SET studio_avatar=(SELECT coalesce(sum(ascii(ch)),0)%8 FROM regexp_split_to_table(a.display_name,'') AS ch) WHERE studio_avatar IS NULL;
