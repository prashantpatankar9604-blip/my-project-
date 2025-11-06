// server/lib/db.js
// Minimal MySQL helper for server/runtime use (CommonJS). No side-effects at import time.
const mysql = require('mysql2/promise');
require('dotenv').config();

let pool = null;

async function createPool() {
  if (pool) return pool;
  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306');
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const database = process.env.DB_NAME || 'GaneshNursery';

  pool = await mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
  return pool;
}

async function getPool() {
  if (!pool) await createPool();
  return pool;
}

async function query(sql, params) {
  const p = await getPool();
  const [results] = await p.query(sql, params || []);
  return results;
}

module.exports = { createPool, getPool, query };

