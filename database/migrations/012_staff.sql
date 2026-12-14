ALTER TABLE shop_accounts ADD COLUMN staff_role text
    CHECK (staff_role IS NULL OR (role = 'customer' AND staff_role IN ('sales','stock','manager')));
CREATE INDEX shop_sessions_account_expiry ON shop_sessions(account_id, expires_at);
