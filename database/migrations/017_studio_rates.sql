CREATE TABLE studio_area_rates (
 area_id text PRIMARY KEY REFERENCES cod_shipping_areas(id),
 fee integer NOT NULL CHECK(fee BETWEEN 0 AND 100000000)
);
ALTER TABLE cod_orders ADD COLUMN internal_note text NOT NULL DEFAULT '';
