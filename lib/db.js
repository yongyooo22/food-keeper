import pg from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import { DEFAULT_KINDS } from '../public/shared.js';

export class NoDatabaseError extends Error {}

let pool;
let ready;

export function getPool() {
  if (pool) return pool;
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) throw new NoDatabaseError('DATABASE_URL is not set');
  pool = new pg.Pool({ connectionString, max: 3, idleTimeoutMillis: 5000, connectionTimeoutMillis: 10000 });
  // 쉬는 연결이 끊겨도 함수가 죽지 않게 한다.
  pool.on('error', (err) => console.error('idle connection error', err.message));
  attachDatabasePool(pool);
  return pool;
}

export async function transaction(work) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// 표가 없으면 만들고 기본 기한을 한 번만 넣는다. 인스턴스마다 처음 한 번 실행된다.
export function ensureSchema() {
  ready ??= transaction(async (db) => {
    await db.query('SELECT pg_advisory_xact_lock(60419741)');
    await db.query(`
      CREATE TABLE IF NOT EXISTS kinds (
        id text PRIMARY KEY,
        grp text NOT NULL,
        name text NOT NULL,
        fridge integer,
        freezer integer,
        kimchi integer,
        guide text NOT NULL DEFAULT '',
        source text NOT NULL DEFAULT '',
        sort integer NOT NULL DEFAULT 1000
      );
      CREATE TABLE IF NOT EXISTS items (
        id uuid PRIMARY KEY,
        name text NOT NULL,
        amount text NOT NULL DEFAULT '',
        memo text NOT NULL DEFAULT '',
        slot text NOT NULL,
        kind_id text REFERENCES kinds(id) ON DELETE SET NULL,
        put_on date NOT NULL,
        base_on date NOT NULL,
        due_on date,
        created_at timestamptz NOT NULL DEFAULT now()
      );
      CREATE TABLE IF NOT EXISTS slot_names (slot text PRIMARY KEY, name text NOT NULL);
      CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value integer NOT NULL);
    `);
    const seeded = await db.query("INSERT INTO settings VALUES ('seeded', 1) ON CONFLICT DO NOTHING");
    if (seeded.rowCount === 1) {
      await db.query(
        `INSERT INTO kinds (id, grp, name, fridge, freezer, kimchi, guide, source, sort)
         SELECT id, grp, name, fridge, freezer, kimchi, guide, source, sort
         FROM jsonb_populate_recordset(NULL::kinds, $1::jsonb)`,
        [JSON.stringify(DEFAULT_KINDS)],
      );
    }
  }).catch((err) => {
    ready = undefined;
    throw err;
  });
  return ready;
}

export async function closePool() {
  await pool?.end();
  pool = undefined;
  ready = undefined;
}
