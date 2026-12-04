// npm run migrate: bring the database up to date.
// Migrations take the direct (unpooled) connection: the migration lock is session-level,
// and PgBouncer (the pooled connection) doesn't keep session state. The app itself uses the
// pooled DATABASE_URL.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPool } from '../lib/db.mjs';
import { migrate } from '../lib/migrate.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('Set DATABASE_URL_UNPOOLED (or DATABASE_URL) first. See SETUP.md.');
  process.exit(1);
}
console.log(`Migrating over the ${process.env.DATABASE_URL_UNPOOLED ? 'direct (unpooled)' : 'DATABASE_URL'} connection`);
const pool = createPool(url, { max: 1 });
try {
  const ran = await migrate(pool, join(here, '..', 'migrations'));
  console.log(ran.length ? `Applied: ${ran.join(', ')}` : 'Database is up to date.');
} finally {
  await pool.end();
}
