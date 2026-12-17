CREATE TABLE support_staff_reads (
    thread_id uuid NOT NULL REFERENCES support_threads(id) ON DELETE CASCADE,
    reader text NOT NULL,
    message_id bigint NOT NULL REFERENCES support_messages(id) ON DELETE CASCADE,
    PRIMARY KEY (thread_id, reader)
);

CREATE INDEX support_messages_customer_idx
    ON support_messages(thread_id, id DESC) WHERE sender_role = 'customer';
