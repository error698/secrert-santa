// Local server: npm start (reads DATABASE_URL and PUBLIC_BASE_URL from .env.local if present).
import { createApp } from '../lib/app.mjs';

const port = Number(process.env.PORT || 3000);
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. See SETUP.md.');
  process.exit(1);
}
const publicBaseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${port}`;
const { server } = createApp({ databaseUrl, publicBaseUrl });
server.listen(port, () => console.log(`Secret Santa on ${publicBaseUrl}`));
