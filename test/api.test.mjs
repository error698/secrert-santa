import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../lib/app.mjs';
import { startTestDatabase, stopTestDatabase, resetDatabase } from './db.mjs';

const roomy = {
  createEvent: { windowMs: 60_000, max: 1000 },
  authFailures: { windowMs: 60_000, max: 1000 },
};

let DATABASE_URL;
before(async () => {
  DATABASE_URL = await startTestDatabase();
});
after(async () => {
  await stopTestDatabase();
});

async function start(limits = roomy) {
  await resetDatabase(DATABASE_URL);
  const { server, store } = createApp({ databaseUrl: DATABASE_URL, publicBaseUrl: 'http://localhost', limits });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    base,
    store,
    sql: async (text, params = []) => (await store.pool.query(text, params)).rows,
    close: async () => {
      await new Promise((resolve) => server.close(resolve));
      await store.close();
    },
  };
}

async function api(base, method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
}

const NAMES = ['Asha', 'Ben', 'Chitra', 'Dev', 'Esha', 'Farid', 'Gita'];

async function setup(count = 5, limits) {
  const env = await start(limits);
  const created = await api(env.base, 'POST', '/api/events', {
    body: { name: 'Family Santa 2026', organizerName: 'Manas', organizerWhatsapp: '+91 98765 00000' },
  });
  const { id, organizerToken } = created.json;
  const text = NAMES.slice(0, count)
    .map((name, i) => `${name}, 900000${String(i).padStart(4, '0')}`)
    .join('\n');
  const added = await api(env.base, 'POST', `/api/events/${id}/participants`, {
    token: organizerToken,
    body: { text },
  });
  assert.equal(added.status, 201, JSON.stringify(added.json));
  const rows = await env.sql(
    'SELECT id, name, reveal_token FROM participants WHERE event_id = $1 ORDER BY id',
    [id],
  );
  return { ...env, id, organizerToken, rows };
}

const drawAndFinalise = async (env) => {
  await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
  return api(env.base, 'POST', `/api/events/${env.id}/finalise`, {
    token: env.organizerToken,
    body: { confirm: true },
  });
};

// ---- phone numbers and bulk paste ----

test('phone numbers: Indian default, international, and bad input', async () => {
  const { normalisePhone } = await import('../lib/phone.mjs');
  assert.equal(normalisePhone('98765 43210').e164, '+919876543210');
  assert.equal(normalisePhone('+91 98765-43210').e164, '+919876543210');
  assert.equal(normalisePhone('0091 98765 43210').e164, '+919876543210');
  assert.equal(normalisePhone('+1 415 555 2671').e164, '+14155552671');
  assert.ok(normalisePhone('12345').error);
  assert.ok(normalisePhone('').error);
  assert.ok(normalisePhone('+0 123 456 7890').error);
});

test('bulk paste: separators, blank lines and per-line errors', async () => {
  const { parseParticipantLines } = await import('../lib/parse.mjs');
  const good = parseParticipantLines('Asha, 9876543210\n\nBen - +44 7700 900123\nChitra 9000000002\n');
  assert.deepEqual(good.rows, [
    { name: 'Asha', whatsapp: '+919876543210' },
    { name: 'Ben', whatsapp: '+447700900123' },
    { name: 'Chitra', whatsapp: '+919000000002' },
  ]);
  assert.equal(good.errors.length, 0);
  const bad = parseParticipantLines('Asha, 9876543210\nNo number here\nDev, 123');
  assert.equal(bad.rows.length, 1);
  assert.deepEqual(bad.errors.map((e) => e.line), [2, 3]);
});

// ---- organiser access and blindness ----

test('organiser routes need the right token', async () => {
  const env = await setup(3);
  try {
    assert.equal((await api(env.base, 'GET', `/api/events/${env.id}`)).status, 401);
    assert.equal((await api(env.base, 'GET', `/api/events/${env.id}`, { token: 'nope' })).status, 401);
    assert.equal((await api(env.base, 'GET', `/api/events/${env.id}`, { token: env.organizerToken })).status, 200);
  } finally {
    await env.close();
  }
});

test('repeated wrong tokens are slowed down', async () => {
  const env = await setup(3, { ...roomy, authFailures: { windowMs: 60_000, max: 3 } });
  try {
    for (let i = 0; i < 3; i++) {
      assert.equal((await api(env.base, 'GET', `/api/events/${env.id}`, { token: 'bad' })).status, 401);
    }
    assert.equal((await api(env.base, 'GET', `/api/events/${env.id}`, { token: 'bad' })).status, 429);
  } finally {
    await env.close();
  }
});

test('organiser views never show who is drawing whom', async () => {
  const env = await setup(5);
  try {
    await drawAndFinalise(env);
    const dashboard = await api(env.base, 'GET', `/api/events/${env.id}`, { token: env.organizerToken });
    const people = await api(env.base, 'GET', `/api/events/${env.id}/participants`, { token: env.organizerToken });
    for (const view of [dashboard.json, people.json]) {
      const text = JSON.stringify(view);
      for (const row of env.rows) assert.ok(!text.includes(row.reveal_token), 'reveal token leaked');
      assert.ok(!/recipient|giver/.test(text), 'pairing field leaked');
    }
    assert.equal(dashboard.json.participants, 5);
    assert.equal(dashboard.json.delivery.pending, 5);
  } finally {
    await env.close();
  }
});

// ---- participants ----

test('a bad line adds nobody, and duplicate numbers are refused', async () => {
  const env = await setup(3);
  try {
    const before = (await env.sql('SELECT COUNT(*)::int AS n FROM participants'))[0].n;
    const mixed = await api(env.base, 'POST', `/api/events/${env.id}/participants`, {
      token: env.organizerToken,
      body: { text: 'Hari, 9111111111\nthis line is wrong' },
    });
    assert.equal(mixed.status, 400);
    assert.equal((await env.sql('SELECT COUNT(*)::int AS n FROM participants'))[0].n, before);

    const dup = await api(env.base, 'POST', `/api/events/${env.id}/participants`, {
      token: env.organizerToken,
      body: { text: 'Other Asha, 900000 0000' },
    });
    assert.equal(dup.status, 400);
    assert.match(dup.json.error, /already in this event/);
  } finally {
    await env.close();
  }
});

test('editing and removing people resets a draft draw', async () => {
  const env = await setup(4);
  try {
    await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
    let dash = await api(env.base, 'GET', `/api/events/${env.id}`, { token: env.organizerToken });
    assert.equal(dash.json.event.status, 'drawn');
    const removed = await api(env.base, 'DELETE', `/api/events/${env.id}/participants/${env.rows[0].id}`, {
      token: env.organizerToken,
    });
    assert.equal(removed.status, 200);
    dash = await api(env.base, 'GET', `/api/events/${env.id}`, { token: env.organizerToken });
    assert.equal(dash.json.event.status, 'registering');
    assert.equal((await env.sql('SELECT COUNT(*)::int AS n FROM draws'))[0].n, 0);
  } finally {
    await env.close();
  }
});

test('a non-numeric participant id is just not found', async () => {
  const env = await setup(3);
  try {
    const res = await api(env.base, 'DELETE', `/api/events/${env.id}/participants/abc`, { token: env.organizerToken });
    assert.equal(res.status, 404);
  } finally {
    await env.close();
  }
});

test('a draw needs at least three people', async () => {
  const env = await setup(2);
  try {
    assert.equal((await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken })).status, 400);
  } finally {
    await env.close();
  }
});

// ---- draw, finalise, reveal ----

test('reveal is locked until the draw is finalised', async () => {
  const env = await setup(4);
  try {
    await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
    assert.equal((await api(env.base, 'GET', `/api/reveal/${env.rows[0].reveal_token}`)).status, 409);
    assert.equal((await api(env.base, 'GET', '/api/reveal/not-a-real-token')).status, 404);
  } finally {
    await env.close();
  }
});

test('finalising needs explicit confirmation', async () => {
  const env = await setup(4);
  try {
    await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
    const noConfirm = await api(env.base, 'POST', `/api/events/${env.id}/finalise`, {
      token: env.organizerToken,
      body: {},
    });
    assert.equal(noConfirm.status, 400);
    const ok = await api(env.base, 'POST', `/api/events/${env.id}/finalise`, {
      token: env.organizerToken,
      body: { confirm: true },
    });
    assert.equal(ok.status, 200);
  } finally {
    await env.close();
  }
});

test('finalising twice is refused, so no link is sent twice', async () => {
  const env = await setup(3);
  try {
    await drawAndFinalise(env);
    const again = await api(env.base, 'POST', `/api/events/${env.id}/finalise`, {
      token: env.organizerToken,
      body: { confirm: true },
    });
    assert.equal(again.status, 409);
  } finally {
    await env.close();
  }
});

test('every person sees exactly one recipient, forming one loop, and nobody sees themselves', async () => {
  for (const count of [3, 4, 5, 7]) {
    const env = await setup(count);
    try {
      await drawAndFinalise(env);
      const giverOf = new Map();
      const recipientOf = new Map();
      for (const row of env.rows) {
        const res = await api(env.base, 'GET', `/api/reveal/${row.reveal_token}`);
        assert.equal(res.status, 200, JSON.stringify(res.json));
        assert.equal(res.json.you.name, row.name);
        assert.notEqual(res.json.recipient.name, row.name, 'drew themselves');
        assert.ok(!giverOf.has(res.json.recipient.name), 'recipient drawn twice');
        giverOf.set(res.json.recipient.name, row.name);
        recipientOf.set(row.name, res.json.recipient.name);
      }
      assert.equal(giverOf.size, count);
      let current = env.rows[0].name;
      let steps = 0;
      do {
        current = recipientOf.get(current);
        steps++;
      } while (current !== env.rows[0].name && steps <= count);
      assert.equal(steps, count, 'draw is not a single loop');
    } finally {
      await env.close();
    }
  }
});

test('after finalising, the list and draw are locked', async () => {
  const env = await setup(4);
  try {
    await drawAndFinalise(env);
    assert.equal((await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken })).status, 409);
    assert.equal(
      (await api(env.base, 'POST', `/api/events/${env.id}/participants`, {
        token: env.organizerToken,
        body: { text: 'Late, 9000009999' },
      })).status,
      409,
    );
    assert.equal(
      (await api(env.base, 'DELETE', `/api/events/${env.id}/participants/${env.rows[0].id}`, {
        token: env.organizerToken,
      })).status,
      409,
    );
  } finally {
    await env.close();
  }
});

test('a redraw never repeats a pairing from the draft it replaces', async () => {
  const env = await setup(6);
  try {
    await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
    const pairs = async () =>
      new Map(
        (await env.sql('SELECT giver_id, recipient_id FROM draws WHERE finalised = false')).map((r) => [
          r.giver_id,
          r.recipient_id,
        ]),
      );
    let previous = await pairs();
    for (let i = 0; i < 5; i++) {
      const res = await api(env.base, 'POST', `/api/events/${env.id}/draw`, { token: env.organizerToken });
      assert.equal(res.status, 200);
      assert.equal(res.json.redraw, true);
      assert.equal(res.json.recipient, undefined, 'a redraw must not return the result');
      const next = await pairs();
      for (const [giver, recipient] of next) assert.notEqual(recipient, previous.get(giver));
      previous = next;
    }
  } finally {
    await env.close();
  }
});

// ---- links, delivery, privacy of the message ----

test("WhatsApp texts carry only the person's own link, never someone else's match", async () => {
  const env = await setup(4);
  try {
    await drawAndFinalise(env);
    const links = await api(env.base, 'GET', `/api/events/${env.id}/links`, { token: env.organizerToken });
    assert.equal(links.status, 200);
    for (const link of links.json.links) {
      assert.match(link.whatsappUrl, /^https:\/\/wa\.me\/\d+\?text=/);
      const text = decodeURIComponent(link.whatsappUrl.split('?text=')[1]);
      assert.ok(text.includes(link.revealUrl), 'message must carry the link');
      for (const other of links.json.links) {
        if (other.name !== link.name) assert.ok(!text.includes(other.name), 'message names someone else');
      }
    }
  } finally {
    await env.close();
  }
});

test('links are not offered before finalising', async () => {
  const env = await setup(3);
  try {
    const links = await api(env.base, 'GET', `/api/events/${env.id}/links`, { token: env.organizerToken });
    assert.ok(links.json.links.every((l) => /\/reveal\//.test(l.revealUrl) && l.whatsappUrl === null));
  } finally {
    await env.close();
  }
});

test('marking a link as sent is idempotent and needs finalising first', async () => {
  const env = await setup(3);
  try {
    const pid = env.rows[0].id;
    assert.equal(
      (await api(env.base, 'POST', `/api/events/${env.id}/links/${pid}/sent`, { token: env.organizerToken })).status,
      409,
    );
    await drawAndFinalise(env);
    const first = await api(env.base, 'POST', `/api/events/${env.id}/links/${pid}/sent`, { token: env.organizerToken });
    assert.equal(first.json.alreadyRecorded, false);
    const again = await api(env.base, 'POST', `/api/events/${env.id}/links/${pid}/sent`, { token: env.organizerToken });
    assert.equal(again.json.alreadyRecorded, true);
    const dash = await api(env.base, 'GET', `/api/events/${env.id}`, { token: env.organizerToken });
    assert.equal(dash.json.delivery.sentManually, 1);
    assert.equal(dash.json.delivery.pending, 2);
  } finally {
    await env.close();
  }
});

// ---- gift preferences ----

test('preferences: up to three, shown to the giver after finalising, locked after', async () => {
  const env = await setup(3);
  try {
    const [a, b, c] = env.rows;
    assert.equal(
      (await api(env.base, 'PUT', `/api/prefs/${a.reveal_token}`, { body: { preferences: ['1', '2', '3', '4'] } })).status,
      400,
    );
    await api(env.base, 'PUT', `/api/prefs/${a.reveal_token}`, { body: { preferences: ['Cute stationery'] } });
    await api(env.base, 'PUT', `/api/prefs/${b.reveal_token}`, { body: { preferences: ['Skincare', 'Tea'] } });
    await api(env.base, 'PUT', `/api/prefs/${c.reveal_token}`, { body: { preferences: ['Books'] } });
    await drawAndFinalise(env);

    const seen = await api(env.base, 'GET', `/api/reveal/${a.reveal_token}`);
    const recipientName = seen.json.recipient.name;
    const expected = { Asha: ['Cute stationery'], Ben: ['Skincare', 'Tea'], Chitra: ['Books'] }[recipientName];
    assert.deepEqual(seen.json.recipient.preferences, expected);

    const locked = await api(env.base, 'PUT', `/api/prefs/${a.reveal_token}`, { body: { preferences: ['Nope'] } });
    assert.equal(locked.status, 409);
  } finally {
    await env.close();
  }
});

test('the organiser sees whether preferences exist, not their content', async () => {
  const env = await setup(3);
  try {
    await api(env.base, 'PUT', `/api/prefs/${env.rows[0].reveal_token}`, { body: { preferences: ['Secret hobby'] } });
    const people = await api(env.base, 'GET', `/api/events/${env.id}/participants`, { token: env.organizerToken });
    assert.equal(people.json.participants[0].preferencesSubmitted, true);
    assert.ok(!JSON.stringify(people.json).includes('Secret hobby'));
  } finally {
    await env.close();
  }
});

// ---- pages and colour slots ----

test('the page is served at / and for personal links', async () => {
  const env = await setup(3);
  try {
    for (const path of ['/', '/reveal/some-token', '/prefs/some-token']) {
      const res = await fetch(`${env.base}${path}`);
      assert.equal(res.status, 200);
      assert.match(await res.text(), /Secret Santa/);
    }
  } finally {
    await env.close();
  }
});

test("colour slots match between the organiser list and each person's reveal", async () => {
  const env = await setup(5);
  try {
    await drawAndFinalise(env);
    const list = await api(env.base, 'GET', `/api/events/${env.id}/participants`, { token: env.organizerToken });
    for (const row of env.rows) {
      const res = await api(env.base, 'GET', `/api/reveal/${row.reveal_token}`);
      const entry = list.json.participants.find((p) => p.name === row.name);
      assert.equal(res.json.you.slot, entry.slot);
    }
  } finally {
    await env.close();
  }
});
