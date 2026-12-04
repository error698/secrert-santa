// PostgreSQL connection. Works with Neon (the pooled DATABASE_URL for the app; the direct
// DATABASE_URL_UNPOOLED for migrations) and with a local PostgreSQL (no SSL).

import pg from 'pg';

// DATE columns come back as plain 'YYYY-MM-DD' strings instead of JavaScript Dates.
pg.types.setTypeParser(1082, (value) => value);

// Neon requires TLS. The sslmode is taken out of the URL and set in code, which keeps pg's
// SSL behaviour explicit (pg is changing what sslmode=require means in a future major version).
function splitSsl(connectionString) {
  const url = new URL(connectionString);
  const mode = url.searchParams.get('sslmode');
  url.searchParams.delete('sslmode');
  const ssl = mode && mode !== 'disable' ? { rejectUnauthorized: true } : undefined;
  return { connectionString: url.toString(), ssl };
}

export function createPool(connectionString, { max = 5 } = {}) {
  if (!connectionString) throw new Error('DATABASE_URL is not set. See SETUP.md.');
  const { connectionString: url, ssl } = splitSsl(connectionString);
  return new pg.Pool({
    connectionString: url,
    ssl,
    max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
}
