# Secret Santa: setup

## Requirements

- Node.js 22.13 or newer (tested on Node 24)
- PostgreSQL 17: Neon in production, or a local PostgreSQL for development

## Database

**Neon (production).** Create a project at neon.tech, or add Neon from Vercel's Marketplace (that also sets `DATABASE_URL` in your Vercel project). Neon shows two connection strings:
- the **direct** string: use it for `npm run migrate`, because pooled connections don't keep the session lock the migration takes;
- the **pooled** string: use it as `DATABASE_URL` for the running app.

Both must include `?sslmode=require`.

**Local development.** Run PostgreSQL 17 (for example with Docker, or the installer from postgresql.org), create a database, and set `DATABASE_URL` to its connection string.

**Schema.** Everything is in `migrations/`. `npm run migrate` applies each file once, in order, inside a transaction, and records it in `schema_migrations`. It is safe to run again. Add a new numbered file for each change, and never edit a file that has already run.

## Run

```
npm install
npm run migrate
npm start
```

Open http://localhost:3000.

## Environment variables

| Name | Default | Purpose |
|------|---------|---------|
| `DATABASE_URL` | none (required) | PostgreSQL connection string (see above) |
| `PORT` | `3000` | Port to listen on |
| `PUBLIC_BASE_URL` | `http://localhost:PORT` | Base for the private links sent to people. Set this to your real domain before sharing links. |

## Deploy to Vercel

- **Layout:** `api/[...path].mjs` is the Vercel function that serves every `/api/*` request. `index.html` is served as the static page, and `vercel.json` sends the personal-link pages (`/reveal/…`, `/prefs/…`) to it. `lib/app.mjs` holds the router that both the function and `npm start` use.
- **Environment variables** (set in the Vercel project, for Production):
  - `DATABASE_URL`: the **pooled** Neon connection string (the same as the `DATABASE_URL` in `.env.local`). Mark it sensitive.
  - `PUBLIC_BASE_URL`: your site address, e.g. `https://your-site.vercel.app`. The function refuses to start without it, so personal links can't point at the wrong place.
- **Migrations** run from your own machine against the direct connection (`npm run migrate`), not on Vercel.
- Commit and push, then redeploy. A deployment that hasn't got these variables fails with a server error.

## Tests

```
npm test
```

The tests start a real PostgreSQL 17 (embedded-postgres, installed with `npm install`), apply the migrations, and run 31 API tests plus the draw tests. The first run takes about 15 seconds to start the database.

The tests cover: valid draws across sizes 3–60, no self-draws, one loop, redraws that never repeat a pairing, locking after finalising, finalising only once, organiser views that never show pairings, WhatsApp texts that carry only the person's own link, and phone-number and bulk-paste parsing.

## Delivery

WhatsApp Cloud API delivery is **not configured**. Until Meta credentials exist, the organiser uses the manual fallback:

- `GET /api/events/:id/links` returns a private link and a prefilled `wa.me` text for each person (after finalising).
- The organiser taps each link, sends it, then records it with `POST /api/events/:id/links/:pid/sent`.

The Cloud API will need these values when added (none are used yet): `WA_PHONE_NUMBER_ID`, `WA_ACCESS_TOKEN`, and an approved template name. They must stay on the server.

## Privacy limits

- **Manual fallback:** the organiser receives each private link so they can send it. Anyone holding a link can open it. The organiser can therefore read a match by opening a link. Cloud API delivery would close this gap.
- **Organiser token:** shown once when the event is created. It is stored only as a hash, so a lost token cannot be recovered.
- **Rate limits** are in memory and apply to a single server process.
- **Data retention and deletion** are not implemented yet.

## The page

Open the app through the server, at http://localhost:3000. Opening `index.html` directly, or through another dev server such as port 5500, will not work, because the page talks to the server on the same address.

- **Organiser:** create an event, add people (name and WhatsApp number, with +91 as the default), or paste a list. Shake the tin to draw, draw again if you like, then finalise. Finalising asks for confirmation and locks the draw. Each person then gets a private link to send by WhatsApp. "Mark sent" records a link you've sent by hand.
- **Organiser key:** shown once when the event is created. The page keeps it in this browser's local storage. Anyone with the key can run the event, so keep it private. On another device, enter it under "Already started one?".
- **Each person:** opens their link. Before the draw they can add up to three gift ideas. After finalising they see who they're buying for, and their ideas are locked. The intro is skipped on personal links.
- **Pairings:** the organiser's page never shows who is buying for whom.
