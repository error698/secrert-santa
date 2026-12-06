// npm run build: the app has no bundling step, so "build" checks that everything shipped parses:
// every server and library module, every inline script on the page, and the migration file names.
import { execFileSync } from 'node:child_process';
import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const modules = [
  'lib/app.mjs', 'scripts/serve.mjs', 'api/[...path].mjs',
  'lib/db.mjs', 'lib/draw.mjs', 'lib/limiter.mjs', 'lib/migrate.mjs',
  'lib/parse.mjs', 'lib/phone.mjs', 'lib/store.mjs',
  'scripts/build.mjs', 'scripts/migrate.mjs',
  'test/api.test.mjs', 'test/db.mjs', 'test/draw.test.mjs',
];
for (const file of modules) {
  execFileSync(process.execPath, ['--check', join(root, file)], { stdio: 'pipe' });
}

const html = await readFile(join(root, 'index.html'), 'utf8');
const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
inline.forEach((code) => new Function(code)); // throws on a syntax error

const migrations = (await readdir(join(root, 'migrations'))).filter((f) => f.endsWith('.sql'));
for (const file of migrations) {
  if (!/^\d{3}_[\w-]+\.sql$/.test(file)) throw new Error(`Migration name should look like 001_name.sql: ${file}`);
}

// Vercel serves the static site from public/. The page stays at index.html for local `npm start`;
// this copies it for the deployment. public/ is generated, so it is not committed.
await mkdir(join(root, 'public'), { recursive: true });
await copyFile(join(root, 'index.html'), join(root, 'public', 'index.html'));

console.log(`build ok: ${modules.length} modules, ${inline.length} inline scripts, ${migrations.length} migration(s); page copied to public/`);
