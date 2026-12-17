CREATE TABLE support_threads (
    id uuid PRIMARY KEY,
    customer_id bigint NOT NULL REFERENCES shop_accounts(id),
    product_id text REFERENCES products(id) ON DELETE SET NULL,
    order_id bigint REFERENCES cod_orders(id),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX support_threads_customer_idx ON support_threads(customer_id, updated_at DESC);
CREATE INDEX support_threads_updated_idx ON support_threads(updated_at DESC);

CREATE TABLE support_messages (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    thread_id uuid NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
    request_id uuid UNIQUE,
    sender_role text NOT NULL CHECK (sender_role IN ('customer', 'staff', 'system')),
    sender_actor text NOT NULL,
    body text NOT NULL CHECK (length(btrim(body)) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX support_messages_thread_idx ON support_messages(thread_id, id DESC);
