import mysql, { Pool, PoolConnection } from 'mysql2/promise';
import { config } from 'dotenv';
import path from 'path';
import fs from 'fs';

config();

let pool: Pool | null = null;

/**
 * Initialize a connection pool. If the configured database does not exist,
 * create it first using a temporary connection, then create the real pool
 * pointing at the database.
 */
async function initializePool(): Promise<Pool> {
  if (pool) return pool;

  const host = process.env.DB_HOST || 'localhost';
  const port = parseInt(process.env.DB_PORT || '3306');
  const user = process.env.DB_USER || 'root';
  const password = process.env.DB_PASSWORD || '';
  const dbName = process.env.DB_NAME || 'GaneshNursery';

  // Create a temporary connection pool without a default database so we can
  // create the database if it doesn't exist.
  const tmpPool = await mysql.createPool({ host, port, user, password, waitForConnections: true, connectionLimit: 2 });
  try {
    await tmpPool.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    await tmpPool.query(`USE \`${dbName}\``);
  } catch (err) {
    // Log and rethrow so caller can handle it.
    console.error('Error ensuring database exists:', err);
    await tmpPool.end().catch(() => {});
    throw err;
  }
  // Close temporary pool and create the real pool that uses the database.
  await tmpPool.end();

  pool = await mysql.createPool({
    host,
    port,
    user,
    password,
    database: dbName,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
  });

  return pool;
}

async function initializeDatabase(): Promise<void> {
  try {
    const dbName = process.env.DB_NAME || 'GaneshNursery';
  await initializePool();

    // Read and execute schema (sanitize comments and non-SQL lines first)
    const schemaPath = path.join(process.cwd(), 'database', 'schema_mysql.sql');
    if (fs.existsSync(schemaPath)) {
      let schema = fs.readFileSync(schemaPath, 'utf8');

      // Remove block comments /* ... */
      schema = schema.replace(/\/\*[\s\S]*?\*\//g, '\n');
      // Remove line comments starting with --
      schema = schema.split('\n').map(l => l.trim()).filter(l => !l.startsWith('--')).join('\n');

      // Split by semicolon and run statements that look like SQL
      const candidates = schema.split(';').map(s => s.trim()).filter(Boolean);
      for (const stmt of candidates) {
        const normalized = stmt.replace(/^\s+|\s+$/g, '').split('\n').map(r => r.trim()).join(' ');
        // Only run statements that start with common SQL verbs to avoid stray text
        if (!/^(CREATE|ALTER|INSERT|UPDATE|DELETE|DROP|USE|SELECT|CREATE INDEX|CREATE TABLE)/i.test(normalized)) {
          continue;
        }
        try {
          await pool?.query(normalized);
        } catch (e) {
          console.warn('Schema statement failed (continuing):', e && (e as any).message ? (e as any).message : e, '\nStatement:', normalized.substring(0,200));
        }
      }
    }
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

// Initialize database on startup
initializeDatabase().catch(console.error);

export async function query<T = any>(sql: string, params?: any[]): Promise<T[]> {
  if (!pool) {
    await initializePool();
  }
  try {
    const [results] = await pool!.query(sql, params);
    return results as T[];
  } catch (error) {
    console.error('Query error:', error);
    throw error;
  }
}

export async function getPool(): Promise<Pool> {
  if (!pool) {
    await initializePool();
  }
  return pool!;
}