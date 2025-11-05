// server/lib/db.js
// Minimal, robust MySQL helper for development (CommonJS)
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool = null;

async function initPool() {
  if (pool) return pool;

  pool = await mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'GaneshNursery',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  return pool;
}

async function initializeDatabase() {
  try {
    const dbName = process.env.DB_NAME || 'GaneshNursery';
    const p = await initPool();

    // Create database if missing and switch to it
    await p.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await p.query(`USE \`${dbName}\``);

    // Execute schema file if present (safe: continues on statement errors)
    const schemaPath = path.join(process.cwd(), 'database', 'schema_mysql.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      const statements = schema.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        try {
          if (stmt) await p.query(stmt);
        } catch (e) {
          console.warn('Schema statement failed (continuing):', e && e.message ? e.message : e, '\nStatement:', stmt.substring(0,200));
        }
      }
    }
  } catch (err) {
    console.error('Error initializing database:', err && err.message ? err.message : err);
    throw err;
  }
}

// initialize DB on startup but don't crash dev if it fails
initializeDatabase().catch(err => {
  console.error('Database init failed (continuing):', err && err.message ? err.message : err);
});

async function getPool() {
  if (!pool) await initPool();
  return pool;
}

async function query(sql, params) {
  const p = await getPool();
  try {
    const [results] = await p.query(sql, params || []);
    return results;
  } catch (err) {
    console.error('Query error:', err && err.message ? err.message : err, '\nSQL:', sql);
    throw err;
  }
}

module.exports = { initPool, getPool, query };
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool = null;

async function initPool() {
  if (pool) return pool;
  pool = await mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'GaneshNursery',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
  return pool;
// Clean MySQL DB helper for the server
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

let pool = null;

async function initPool() {
  if (pool) return pool;

  pool = await mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '3306'),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'GaneshNursery',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  return pool;
}

async function initializeDatabase() {
  try {
    const dbName = process.env.DB_NAME || 'GaneshNursery';
    const p = await initPool();

    // create DB if missing and switch to it
    await p.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await p.query(`USE \`${dbName}\``);

    // execute schema file if present
    const schemaPath = path.join(process.cwd(), 'database', 'schema_mysql.sql');
    if (fs.existsSync(schemaPath)) {
      const schema = fs.readFileSync(schemaPath, 'utf8');
      const statements = schema.split(/;\s*\n/).map(s => s.trim()).filter(Boolean);
      for (const stmt of statements) {
        try {
          await p.query(stmt);
        } catch (e) {
          console.warn('Schema statement failed (continuing):', e && e.message ? e.message : e, '\nStatement:', stmt.substring(0,200));
        }
      }
    }
  } catch (err) {
    console.error('Error initializing database:', err && err.message ? err.message : err);
    throw err;
  }
}

// run initialization but don't crash the dev server if it fails
initializeDatabase().catch(err => {
  console.error('Database init failed (continuing):', err && err.message ? err.message : err);
});

async function getPool() {
  if (!pool) await initPool();
  return pool;
}

async function query(sql, params) {
  const p = await getPool();
  try {
    const [results] = await p.query(sql, params || []);
    return results;
  } catch (err) {
    console.error('Query error:', err && err.message ? err.message : err, '\nSQL:', sql);
    throw err;
  }
}

module.exports = { initPool, getPool, query };

