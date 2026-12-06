// Vercel function: every /api/* request goes through the same router as the local server.
// The page itself is static (index.html) and the personal-link pages are rewritten to it in vercel.json.
import { attachDatabasePool } from '@vercel/functions';
import { createApp } from '../lib/app.mjs';

if (!process.env.PUBLIC_BASE_URL) {
  throw new Error('PUBLIC_BASE_URL is not set in Vercel. Set it to your site address, e.g. https://your-site.vercel.app');
}
// One app per warm instance, so its connection pool is reused across requests.
const app = createApp({ databaseUrl: process.env.DATABASE_URL, publicBaseUrl: process.env.PUBLIC_BASE_URL });
attachDatabasePool(app.store.pool);
export default app.handler;
