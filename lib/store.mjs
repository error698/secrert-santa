// Event storage and rules, on PostgreSQL (see lib/db.mjs and migrations/).
//
// Privacy rules enforced here:
//  - Organiser views (dashboard, participant list, links) never include who is
//    drawing whom. They only show counts and statuses.
//  - Draw results are readable only through a giver's own reveal token, and only
//    once the event is finalised.
//  - Organiser tokens are stored as a hash; reveal tokens are random.

import { randomBytes, createHash, timingSafeEqual } from 'node:crypto';
import { drawSecretSanta } from './draw.mjs';
import { normalisePhone, waDigits } from './phone.mjs';
import { createPool } from './db.mjs';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

const bad = (message, details) => new HttpError(400, message, details);
const UNIQUE_VIOLATION = '23505';
const ID_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/1/I

const secret = () => randomBytes(32).toString('base64url');
const hash = (value) => createHash('sha256').update(value).digest('hex');
const safeEqual = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
const tidy = (value, max) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : '';

function newEventId() {
  const bytes = randomBytes(10);
  let id = '';
  for (const byte of bytes) id += ID_ALPHABET[byte % ID_ALPHABET.length];
  return id;
}

function validateName(value) {
  const name = tidy(value, 60);
  if (!name) throw bad('Every participant needs a name');
  return name;
}

function validatePreferences(list) {
  if (list === undefined || list === null) return [];
  if (!Array.isArray(list)) throw bad('Preferences must be a list');
  if (list.length > 3) throw bad('Pick up to three gift preferences');
  return list.map((item) => {
    const text = tidy(item, 80);
    if (!text) throw bad('Preferences cannot be blank');
    return text;
  });
}

// A second participant with the same number in one event.
function duplicateNumber(error, whatsapp, tail = '') {
  if (error.code === UNIQUE_VIOLATION) return bad(`${whatsapp} is already in this event.${tail}`);
  return error;
}

export class Store {
  constructor(pool, { publicBaseUrl = 'http://localhost:3000' } = {}) {
    this.pool = pool;
    this.publicBaseUrl = publicBaseUrl.replace(/\/$/, '');
  }

  static open(connectionString, options) {
    return new Store(createPool(connectionString), options);
  }

  async close() {
    await this.pool.end();
  }

  // Runs fn inside one transaction on one connection.
  async tx(fn) {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  }

  // ---- events and access ----

  async createEvent(input = {}) {
    const name = tidy(input.name, 80);
    if (!name) throw bad('Give the event a name');
    const organizerName = tidy(input.organizerName, 60);
    if (!organizerName) throw bad('Enter the organiser name');
    let organizerWhatsapp = null;
    if (input.organizerWhatsapp) {
      const phone = normalisePhone(input.organizerWhatsapp);
      if (phone.error) throw bad(phone.error);
      organizerWhatsapp = phone.e164;
    }
    const description = tidy(input.description || '', 500);
    const budget = input.budgetInr === undefined ? 500 : Number(input.budgetInr);
    if (!Number.isInteger(budget) || budget < 1 || budget > 100000) {
      throw bad('Budget must be a whole number of rupees');
    }
    const deliveryDate = input.deliveryDate || '2026-12-25';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deliveryDate) || Number.isNaN(Date.parse(deliveryDate))) {
      throw bad('Delivery date must look like 2026-12-25');
    }
    let id;
    do {
      id = newEventId();
    } while ((await this.pool.query('SELECT 1 FROM events WHERE id = $1', [id])).rowCount > 0);
    const organizerToken = secret();
    await this.pool.query(
      `INSERT INTO events (id, name, organizer_name, organizer_whatsapp, description,
         budget_inr, delivery_date, organizer_token_hash)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [id, name, organizerName, organizerWhatsapp, description, budget, deliveryDate, hash(organizerToken)],
    );
    return { id, organizerToken };
  }

  async authorise(eventId, token) {
    const { rows } = await this.pool.query('SELECT * FROM events WHERE id = $1', [eventId]);
    const event = rows[0];
    if (!event) throw new HttpError(404, 'Event not found');
    if (typeof token !== 'string' || !safeEqual(hash(token), event.organizer_token_hash)) {
      throw new HttpError(401, 'Organiser access denied');
    }
    return event;
  }

  assertEditable(event) {
    if (event.status === 'finalised') {
      throw new HttpError(409, 'The draw was finalised, so the list is locked');
    }
  }

  // Any change to people invalidates a draft draw, so the draw has to be run again.
  async resetDraft(db, event) {
    if (event.status === 'drawn') {
      await db.query('DELETE FROM draws WHERE event_id = $1 AND finalised = false', [event.id]);
      await db.query("UPDATE events SET status = 'registering' WHERE id = $1", [event.id]);
    }
  }

  // ---- participants ----

  async addParticipants(eventId, token, entries) {
    const event = await this.authorise(eventId, token);
    this.assertEditable(event);
    if (!Array.isArray(entries) || entries.length === 0) throw bad('Add at least one participant');
    const errors = [];
    const rows = entries.map((entry, index) => {
      let name;
      try {
        name = validateName(entry.name);
      } catch (error) {
        errors.push({ index, error: error.message });
      }
      const phone = normalisePhone(entry.whatsapp);
      if (phone.error) errors.push({ index, error: phone.error });
      return { name, whatsapp: phone.e164 };
    });
    if (errors.length) throw bad('Some participants could not be added. Nobody was added.', errors);

    const existing = new Set(
      (await this.pool.query('SELECT whatsapp FROM participants WHERE event_id = $1', [eventId])).rows.map(
        (r) => r.whatsapp,
      ),
    );
    const seen = new Set();
    for (const row of rows) {
      if (existing.has(row.whatsapp) || seen.has(row.whatsapp)) {
        throw bad(`${row.whatsapp} is already in this event. Nobody was added.`);
      }
      seen.add(row.whatsapp);
    }

    await this.tx(async (db) => {
      for (const row of rows) {
        try {
          await db.query(
            'INSERT INTO participants (event_id, name, whatsapp, reveal_token) VALUES ($1, $2, $3, $4)',
            [eventId, row.name, row.whatsapp, secret()],
          );
        } catch (error) {
          throw duplicateNumber(error, row.whatsapp, ' Nobody was added.');
        }
      }
      await this.resetDraft(db, event);
    });
    return { added: rows.length, status: await this.statusOf(eventId) };
  }

  async updateParticipant(eventId, participantId, token, patch = {}) {
    const event = await this.authorise(eventId, token);
    this.assertEditable(event);
    const current = (
      await this.pool.query('SELECT * FROM participants WHERE id = $1 AND event_id = $2', [participantId, eventId])
    ).rows[0];
    if (!current) throw new HttpError(404, 'Participant not found');
    const name = patch.name === undefined ? current.name : validateName(patch.name);
    let whatsapp = current.whatsapp;
    if (patch.whatsapp !== undefined) {
      const phone = normalisePhone(patch.whatsapp);
      if (phone.error) throw bad(phone.error);
      whatsapp = phone.e164;
    }
    await this.tx(async (db) => {
      try {
        await db.query('UPDATE participants SET name = $1, whatsapp = $2 WHERE id = $3', [
          name,
          whatsapp,
          participantId,
        ]);
      } catch (error) {
        throw duplicateNumber(error, whatsapp);
      }
      await this.resetDraft(db, event);
    });
    return { updated: true, status: await this.statusOf(eventId) };
  }

  async removeParticipant(eventId, participantId, token) {
    const event = await this.authorise(eventId, token);
    this.assertEditable(event);
    await this.tx(async (db) => {
      const result = await db.query('DELETE FROM participants WHERE id = $1 AND event_id = $2', [
        participantId,
        eventId,
      ]);
      if (result.rowCount === 0) throw new HttpError(404, 'Participant not found');
      await this.resetDraft(db, event);
    });
    return { removed: true, status: await this.statusOf(eventId) };
  }

  async listParticipants(eventId, token) {
    await this.authorise(eventId, token);
    const { rows } = await this.pool.query(
      'SELECT id, name, whatsapp, preferences FROM participants WHERE event_id = $1 ORDER BY id',
      [eventId],
    );
    return rows.map((p, slot) => ({
      id: p.id,
      name: p.name,
      whatsapp: p.whatsapp,
      slot,
      // the organiser sees whether preferences were submitted, never what they are
      preferencesSubmitted: p.preferences.length > 0,
    }));
  }

  // ---- status and counts (no pairings anywhere in here) ----

  async statusOf(eventId) {
    const { rows } = await this.pool.query('SELECT status FROM events WHERE id = $1', [eventId]);
    return rows[0]?.status;
  }

  async dashboard(eventId, token) {
    const event = await this.authorise(eventId, token);
    const { rows } = await this.pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM participants WHERE event_id = $1) AS participants,
         (SELECT COUNT(*)::int FROM participants WHERE event_id = $1 AND jsonb_array_length(preferences) > 0) AS with_preferences,
         (SELECT COUNT(*)::int FROM deliveries d JOIN participants p ON p.id = d.participant_id
            WHERE p.event_id = $1 AND d.status = 'pending') AS pending,
         (SELECT COUNT(*)::int FROM deliveries d JOIN participants p ON p.id = d.participant_id
            WHERE p.event_id = $1 AND d.status = 'sent_manual') AS sent_manual`,
      [eventId],
    );
    const c = rows[0];
    return {
      event: {
        id: event.id,
        name: event.name,
        status: event.status,
        budgetInr: event.budget_inr,
        deliveryDate: event.delivery_date,
      },
      participants: c.participants,
      withPreferences: c.with_preferences,
      drawReady: event.status !== 'finalised' && c.participants >= 3,
      canFinalise: event.status === 'drawn',
      delivery: { pending: c.pending, sentManually: c.sent_manual },
    };
  }

  // ---- draw ----

  async draw(eventId, token) {
    const event = await this.authorise(eventId, token);
    if (event.status === 'finalised') throw new HttpError(409, 'The draw is finalised and cannot be redrawn');
    const people = (
      await this.pool.query('SELECT id FROM participants WHERE event_id = $1 ORDER BY id', [eventId])
    ).rows;
    if (people.length < 3) throw bad('Add at least 3 participants before drawing');

    const previous = new Map(
      (
        await this.pool.query(
          'SELECT giver_id, recipient_id FROM draws WHERE event_id = $1 AND finalised = false',
          [eventId],
        )
      ).rows.map((r) => [String(r.giver_id), String(r.recipient_id)]),
    );
    const redraw = previous.size > 0;
    const result = drawSecretSanta(
      people.map((p) => String(p.id)),
      { avoid: redraw ? previous : null },
    );

    await this.tx(async (db) => {
      const locked = (await db.query('SELECT status FROM events WHERE id = $1 FOR UPDATE', [eventId])).rows[0];
      if (locked.status === 'finalised') throw new HttpError(409, 'The draw is finalised and cannot be redrawn');
      await db.query('DELETE FROM draws WHERE event_id = $1 AND finalised = false', [eventId]);
      for (const [giver, recipient] of result) {
        await db.query(
          'INSERT INTO draws (event_id, giver_id, recipient_id, finalised) VALUES ($1, $2, $3, false)',
          [eventId, Number(giver), Number(recipient)],
        );
      }
      await db.query("UPDATE events SET status = 'drawn' WHERE id = $1", [eventId]);
    });
    // The result is not returned: it stays hidden until finalise.
    return { drawn: true, participants: people.length, redraw };
  }

  async finalise(eventId, token, confirm) {
    const event = await this.authorise(eventId, token);
    if (event.status === 'finalised') throw new HttpError(409, 'The draw is already finalised');
    if (event.status !== 'drawn') throw new HttpError(409, 'Run the draw before finalising');
    if (confirm !== true) throw bad('Confirm that you want to finalise. Finalising locks the draw.');

    return this.tx(async (db) => {
      // the row lock stops two finalise requests running at once
      const locked = (await db.query('SELECT status FROM events WHERE id = $1 FOR UPDATE', [eventId])).rows[0];
      if (locked.status === 'finalised') throw new HttpError(409, 'The draw is already finalised');
      if (locked.status !== 'drawn') throw new HttpError(409, 'Run the draw before finalising');
      const people = (await db.query('SELECT COUNT(*)::int AS n FROM participants WHERE event_id = $1', [eventId]))
        .rows[0].n;
      const drafted = (
        await db.query('SELECT COUNT(*)::int AS n FROM draws WHERE event_id = $1 AND finalised = false', [eventId])
      ).rows[0].n;
      if (drafted !== people) throw new HttpError(409, 'The draw is out of date. Run it again.');
      await db.query('UPDATE draws SET finalised = true WHERE event_id = $1 AND finalised = false', [eventId]);
      await db.query("UPDATE events SET status = 'finalised' WHERE id = $1", [eventId]);
      await db.query(
        `INSERT INTO deliveries (participant_id, status, updated_at)
         SELECT id, 'pending', now() FROM participants WHERE event_id = $1
         ON CONFLICT (participant_id) DO NOTHING`,
        [eventId],
      );
      return { finalised: true, participants: people };
    });
  }

  // ---- private links ----

  // Organiser-side: the reveal link for each person. The reveal stays locked until
  // finalising, and the WhatsApp text carries only the link, never the name.
  async links(eventId, token) {
    const event = await this.authorise(eventId, token);
    const { rows } = await this.pool.query(
      `SELECT p.id, p.name, p.whatsapp, p.reveal_token, d.status AS delivery
         FROM participants p LEFT JOIN deliveries d ON d.participant_id = p.id
        WHERE p.event_id = $1 ORDER BY p.id`,
      [eventId],
    );
    const finalised = event.status === 'finalised';
    return rows.map((p) => {
      const revealUrl = `${this.publicBaseUrl}/reveal/${p.reveal_token}`;
      const message =
        `🎄 Hi ${p.name}! The Secret Santa for ${event.name} is ready. ` +
        `Open your private link to see who you're gifting (keep it secret!): ${revealUrl}`;
      return {
        participantId: p.id,
        name: p.name,
        whatsapp: p.whatsapp,
        revealUrl,
        whatsappUrl: finalised
          ? `https://wa.me/${waDigits(p.whatsapp)}?text=${encodeURIComponent(message)}`
          : null,
        delivery: p.delivery || 'pending',
      };
    });
  }

  // The organiser confirms a link was sent by hand. A second confirmation does nothing.
  async markSentManually(eventId, token, participantId) {
    const event = await this.authorise(eventId, token);
    if (event.status !== 'finalised') throw new HttpError(409, 'Finalise the draw before sending links');
    const { rowCount } = await this.pool.query(
      `UPDATE deliveries d SET status = 'sent_manual', updated_at = now()
         FROM participants p
        WHERE d.participant_id = $1 AND p.id = d.participant_id AND p.event_id = $2
          AND d.status <> 'sent_manual'`,
      [participantId, eventId],
    );
    if (rowCount > 0) return { status: 'sent_manual', alreadyRecorded: false };
    const existing = (
      await this.pool.query(
        `SELECT d.status FROM deliveries d JOIN participants p ON p.id = d.participant_id
          WHERE d.participant_id = $1 AND p.event_id = $2`,
        [participantId, eventId],
      )
    ).rows[0];
    if (!existing) throw new HttpError(404, 'Participant not found');
    return { status: 'sent_manual', alreadyRecorded: true };
  }

  // ---- participant side ----

  async participantByToken(token) {
    const { rows } = await this.pool.query(
      `SELECT p.*, e.status AS event_status, e.name AS event_name, e.budget_inr, e.delivery_date
         FROM participants p JOIN events e ON e.id = p.event_id
        WHERE p.reveal_token = $1`,
      [typeof token === 'string' ? token : ''],
    );
    if (!rows[0]) throw new HttpError(404, 'This link is not valid');
    return rows[0];
  }

  // Colour slot: this person's position in the event list (ordered by id).
  async slotOf(me) {
    const { rows } = await this.pool.query(
      'SELECT COUNT(*)::int AS n FROM participants WHERE event_id = $1 AND id < $2',
      [me.event_id, me.id],
    );
    return rows[0].n;
  }

  async reveal(token) {
    const me = await this.participantByToken(token);
    if (me.event_status !== 'finalised') {
      throw new HttpError(409, 'The draw has not been finalised yet. Check back once the organiser has finalised it.');
    }
    const match = (
      await this.pool.query(
        `SELECT r.name, r.preferences FROM draws d JOIN participants r ON r.id = d.recipient_id
          WHERE d.giver_id = $1 AND d.finalised = true`,
        [me.id],
      )
    ).rows[0];
    if (!match) throw new HttpError(500, 'Your match is missing. Ask the organiser to contact support.');
    return {
      eventName: me.event_name,
      budgetInr: me.budget_inr,
      deliveryDate: me.delivery_date,
      you: { name: me.name, slot: await this.slotOf(me) },
      recipient: { name: match.name, preferences: match.preferences },
    };
  }

  async getPreferences(token) {
    const me = await this.participantByToken(token);
    return {
      name: me.name,
      slot: await this.slotOf(me),
      preferences: me.preferences,
      locked: me.event_status === 'finalised',
    };
  }

  async setPreferences(token, list) {
    const me = await this.participantByToken(token);
    if (me.event_status === 'finalised') {
      throw new HttpError(409, 'Preferences are locked because the draw is finalised');
    }
    const preferences = validatePreferences(list);
    // the event status is checked again in the same statement, in case it was finalised meanwhile
    const { rowCount } = await this.pool.query(
      `UPDATE participants p SET preferences = $1::jsonb
         FROM events e
        WHERE p.id = $2 AND e.id = p.event_id AND e.status <> 'finalised'`,
      [JSON.stringify(preferences), me.id],
    );
    if (rowCount === 0) throw new HttpError(409, 'Preferences are locked because the draw is finalised');
    return { preferences };
  }
}
