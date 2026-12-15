ALTER TABLE product_reviews DROP CONSTRAINT product_reviews_comment_check,
  ADD CONSTRAINT product_reviews_comment_check CHECK (char_length(comment) <= 500);
ALTER TABLE order_review_groups DROP CONSTRAINT order_review_groups_comment_check,
  ADD CONSTRAINT order_review_groups_comment_check CHECK (char_length(comment) <= 500);
