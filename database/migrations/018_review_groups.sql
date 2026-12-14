CREATE TABLE order_review_groups (
  order_id bigint NOT NULL REFERENCES cod_orders(id) ON DELETE CASCADE,
  group_key text NOT NULL,
  name text NOT NULL,
  image text,
  quantities jsonb NOT NULL,
  rating smallint CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) BETWEEN 1 AND 500),
  created_at timestamptz,
  visible boolean NOT NULL DEFAULT true,
  reply text CHECK (char_length(reply)<=500),
  PRIMARY KEY(order_id,group_key)
);

-- Only unbundled units qualify for separate product reviews.
CREATE VIEW review_single_items AS
SELECT i.order_id,i.variant_id FROM cod_order_items i
WHERE i.quantity > coalesce((SELECT sum((g.quantities->>i.variant_id)::integer)
 FROM order_review_groups g WHERE g.order_id=i.order_id),0);
