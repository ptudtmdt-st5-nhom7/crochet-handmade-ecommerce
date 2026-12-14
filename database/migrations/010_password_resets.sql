CREATE TABLE shop_password_resets (
    account_id bigint PRIMARY KEY REFERENCES shop_accounts(id) ON DELETE CASCADE,
    digest bytea NOT NULL,
    requested_at timestamptz NOT NULL DEFAULT now(),
    attempts smallint NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5)
);
