ALTER TABLE product_reviews
    ADD COLUMN visible boolean NOT NULL DEFAULT true,
    ADD COLUMN reply text CHECK (char_length(reply) <= 500);
