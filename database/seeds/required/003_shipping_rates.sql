INSERT INTO shop_shipping_rates (region, fee)
VALUES
    ('hcm', 20000),
    ('other', 40000)
ON CONFLICT (region) DO NOTHING;
