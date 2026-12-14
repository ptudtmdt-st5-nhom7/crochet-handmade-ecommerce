async function findSessionAccount(pool, hash) {
    const { rows: [account] } = await pool.query(
      "SELECT a.* FROM shop_sessions s JOIN shop_accounts a ON a.id = s.account_id "
      + "WHERE s.token_hash = $1 AND s.expires_at > now() AND a.active", [hash],
    );
    return account;
}
module.exports = { findSessionAccount };
