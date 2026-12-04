// A real PostgreSQL 17 for the test run (embedded-postgres), with the schema applied.
import EmbeddedPostgres from 'embedded-postgres';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool } from '../lib/db.mjs';
import { migrate } from '../lib/migrate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.TEST_PG_PORT || 54329);
const DB = 'secret_santa_test';
let cluster = null;
let dataDir = null;
let url = null;

export async function startTestDatabase() {
  if (url) return url;
  dataDir = mkdtempSync(join(tmpdir(), 'secret-santa-pg-'));
  cluster = new EmbeddedPostgres({
    databaseDir: join(dataDir, 'data'),
    user: 'postgres',
    password: 'postgres',
    port: PORT,
    persistent: false,
    autoRehydrateSymlinks: true,
  });
  await cluster.initialise();
  await cluster.start();
  await cluster.createDatabase(DB);
  url = `postgres://postgres:postgres@127.0.0.1:${PORT}/${DB}`;
  const pool = createPool(url, { max: 1 });
  try {
    await migrate(pool, join(here, '..', 'migrations'));
  } finally {
    await pool.end();
  }
  return url;
}

// Empties every table so each test starts from nothing.
export async function resetDatabase(connectionString) {
  const pool = createPool(connectionString, { max: 1 });
  try {
    await pool.query('TRUNCATE events, participants, draws, deliveries RESTART IDENTITY CASCADE');
  } finally {
    await pool.end();
  }
}

export async function stopTestDatabase() {
  if (!cluster) return;
  await cluster.stop();
  cluster = null;
  url = null;
  try {
    rmSync(dataDir, { recursive: true, force: true });
  } catch {
    // Windows can hold files for a moment after the server stops; the temp folder is harmless.
  }
}
