CREATE TABLE IF NOT EXISTS shop_shipping_rates (
    region TEXT PRIMARY KEY
        CHECK (region IN ('hcm', 'other')),
    fee INTEGER NOT NULL
        CHECK (fee BETWEEN 0 AND 100000000)
);
