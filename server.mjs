// HTTP API for Secret Santa. Plain node:http, no framework. Data lives in PostgreSQL.
//
//   GET  /                              the page (index.html)
//   GET  /reveal/:token, /prefs/:token  the same page, for a person's own link
//   POST /api/events                    create an event; returns the organiser token once
//   GET  /api/events/:id                organiser dashboard (counts only, no pairings)
//   GET  /api/events/:id/participants   people in the event (no preferences content)
//   POST /api/events/:id/participants   add people: { entries:[{name,whatsapp}] } or { text }
//   PATCH  /api/events/:id/participants/:pid
//   DELETE /api/events/:id/participants/:pid
//   POST /api/events/:id/draw           run or redraw (nothing is returned)
//   POST /api/events/:id/finalise       { confirm:true } locks the draw
//   GET  /api/events/:id/links          private links and WhatsApp texts (after finalising)
//   POST /api/events/:id/links/:pid/sent  organiser confirms a link was sent by hand
//   GET  /api/reveal/:token             a person's own match (after finalising)
//   GET  /api/prefs/:token              a person's own preferences
//   PUT  /api/prefs/:token              set preferences: { preferences:[...] }
//
// Organiser routes need "Authorization: Bearer <organiser token>".

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Store, HttpError } from './lib/store.mjs';
import { createLimiter } from './lib/limiter.mjs';
import { parseParticipantLines } from './lib/parse.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const MAX_BODY = 64 * 1024;

const defaultLimits = {
  createEvent: { windowMs: 60 * 60 * 1000, max: 10 },
  authFailures: { windowMs: 15 * 60 * 1000, max: 30 },
};

export function createApp({ databaseUrl, publicBaseUrl = 'http://localhost:3000', limits = defaultLimits } = {}) {
  const store = Store.open(databaseUrl, { publicBaseUrl });
  const createLimit = createLimiter(limits.createEvent);
  const authLimit = createLimiter(limits.authFailures);

  async function readJson(req) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) throw new HttpError(413, 'That request is too large');
      chunks.push(chunk);
    }
    if (chunks.length === 0) return {};
    try {
      return JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      throw new HttpError(400, 'Send the request as JSON');
    }
  }

  const bearer = (req) => {
    const header = req.headers.authorization || '';
    return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  };

  function send(res, status, body) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(JSON.stringify(body));
  }

  function sendPage(res) {
    return readFile(join(here, 'index.html')).then((html) => {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    });
  }

  // Failed attempts are counted per address, so guessing tokens is slowed down.
  function guardAttempts(ip, limiter) {
    if (!limiter.allowed(ip)) throw new HttpError(429, 'Too many failed attempts. Try again later.');
  }
  const countFailure = (ip, error) => {
    if (error instanceof HttpError && error.status === 401) authLimit.record(ip);
    throw error;
  };

  async function route(req, res) {
    const ip = req.socket.remoteAddress || 'unknown';
    const url = new URL(req.url, 'http://localhost');
    const parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const method = req.method;

    if (method === 'GET' && parts.length === 0) return sendPage(res);
    if (method === 'GET' && (parts[0] === 'reveal' || parts[0] === 'prefs') && parts.length === 2) {
      return sendPage(res);
    }
    if (parts[0] !== 'api') throw new HttpError(404, 'Not found');

    // POST /api/events
    if (method === 'POST' && parts.length === 2 && parts[1] === 'events') {
      if (!createLimit.allowed(ip)) throw new HttpError(429, 'Too many events created from here. Try again later.');
      const created = await store.createEvent(await readJson(req));
      createLimit.record(ip);
      return send(res, 201, created);
    }

    // a person's own link: the token in the path is the only credential
    if (parts[1] === 'reveal' && method === 'GET' && parts.length === 3) {
      guardAttempts(ip, authLimit);
      try {
        return send(res, 200, await store.reveal(parts[2]));
      } catch (error) {
        return countFailure(ip, error);
      }
    }
    if (parts[1] === 'prefs' && parts.length === 3 && (method === 'GET' || method === 'PUT')) {
      guardAttempts(ip, authLimit);
      try {
        if (method === 'GET') return send(res, 200, await store.getPreferences(parts[2]));
        const body = await readJson(req);
        return send(res, 200, await store.setPreferences(parts[2], body.preferences));
      } catch (error) {
        return countFailure(ip, error);
      }
    }

    if (parts[1] !== 'events' || !parts[2]) throw new HttpError(404, 'Not found');
    const eventId = parts[2];
    const sub = parts[3];
    const participantId = /^\d+$/.test(parts[4] || '') ? Number(parts[4]) : NaN;
    guardAttempts(ip, authLimit);
    const token = bearer(req);

    try {
      if (parts.length === 3 && method === 'GET') {
        return send(res, 200, await store.dashboard(eventId, token));
      }
      if (sub === 'participants' && parts.length === 4) {
        if (method === 'GET') {
          return send(res, 200, { participants: await store.listParticipants(eventId, token) });
        }
        if (method === 'POST') {
          const body = await readJson(req);
          let entries = body.entries;
          if (typeof body.text === 'string') {
            const parsed = parseParticipantLines(body.text);
            if (parsed.errors.length) {
              throw new HttpError(400, 'Some lines could not be read. Nobody was added.', parsed.errors);
            }
            entries = parsed.rows;
          }
          return send(res, 201, await store.addParticipants(eventId, token, entries));
        }
      }
      if (sub === 'participants' && parts.length === 5) {
        if (!Number.isSafeInteger(participantId)) throw new HttpError(404, 'Participant not found');
        if (method === 'PATCH') {
          return send(res, 200, await store.updateParticipant(eventId, participantId, token, await readJson(req)));
        }
        if (method === 'DELETE') {
          return send(res, 200, await store.removeParticipant(eventId, participantId, token));
        }
      }
      if (sub === 'draw' && method === 'POST' && parts.length === 4) {
        return send(res, 200, await store.draw(eventId, token));
      }
      if (sub === 'finalise' && method === 'POST' && parts.length === 4) {
        const body = await readJson(req);
        return send(res, 200, await store.finalise(eventId, token, body.confirm));
      }
      if (sub === 'links' && method === 'GET' && parts.length === 4) {
        return send(res, 200, { links: await store.links(eventId, token) });
      }
      if (sub === 'links' && method === 'POST' && parts[5] === 'sent' && parts.length === 6) {
        if (!Number.isSafeInteger(participantId)) throw new HttpError(404, 'Participant not found');
        return send(res, 200, await store.markSentManually(eventId, token, participantId));
      }
    } catch (error) {
      return countFailure(ip, error);
    }
    throw new HttpError(404, 'Not found');
  }

  const server = createServer(async (req, res) => {
    try {
      await route(req, res);
    } catch (error) {
      if (error instanceof HttpError) {
        if (res.headersSent) return res.end();
        return send(res, error.status, { error: error.message, details: error.details });
      }
      console.error(new Date().toISOString(), req.method, req.url, error);
      if (!res.headersSent) send(res, 500, { error: 'Something went wrong. Please try again.' });
    }
  });

  return { server, store };
}

// Run directly: node server.mjs (needs DATABASE_URL; see SETUP.md)
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 3000);
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL is not set. See SETUP.md.');
    process.exit(1);
  }
  const publicBaseUrl = process.env.PUBLIC_BASE_URL || `http://localhost:${port}`;
  const { server } = createApp({ databaseUrl, publicBaseUrl });
  server.listen(port, () => console.log(`Secret Santa on ${publicBaseUrl}`));
}
