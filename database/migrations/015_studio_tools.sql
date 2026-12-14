CREATE TABLE studio_materials (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 product_id text NOT NULL REFERENCES products(id), material text NOT NULL,
 quantity numeric(10,2) NOT NULL CHECK(quantity>0), unit text NOT NULL,
 price integer NOT NULL CHECK(price>=0), UNIQUE(product_id, material, unit)
);
CREATE TABLE studio_settings (id text PRIMARY KEY, value text NOT NULL);
INSERT INTO studio_settings VALUES ('name','Lenly Crochet'),('email',''),('address',''),('currency','VND'),('zone','Asia/Ho_Chi_Minh');
CREATE TABLE studio_cash (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 title text NOT NULL, day date NOT NULL, method text NOT NULL, amount integer NOT NULL CHECK(amount<>0),
 voided boolean NOT NULL DEFAULT false
);
CREATE TABLE studio_images (id text PRIMARY KEY, content bytea NOT NULL);
