const path = require("node:path");
require("dotenv").config({
  quiet: true,
  path: path.resolve(__dirname, "../../.env"),
});

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || undefined,
  connectionTimeoutMillis: 5000,
  query_timeout: 5000,
});

pool.on("error", () => {
  console.error("Ket noi PostgreSQL trong pool bi gian doan.");
});

module.exports = pool;
