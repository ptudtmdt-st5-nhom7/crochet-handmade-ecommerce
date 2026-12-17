ALTER TABLE support_messages DROP CONSTRAINT support_messages_body_check;
ALTER TABLE support_messages ADD CONSTRAINT support_messages_body_length
    CHECK (length(body) <= 2000);

CREATE TABLE support_message_images (
    message_id bigint PRIMARY KEY REFERENCES support_messages(id) ON DELETE CASCADE,
    mime text NOT NULL CHECK (mime IN ('image/jpeg', 'image/png', 'image/webp')),
    content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 2097152)
);
