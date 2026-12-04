// Bulk paste: one participant per line, "Name, WhatsApp number".
// Accepted separators: comma, semicolon, pipe, tab, or spaces before the number
// (with an optional dash). Each line is checked on its own, and the caller
// decides whether to add nothing when any line is wrong.

import { normalisePhone } from './phone.mjs';

export function parseParticipantLines(text) {
  const rows = [];
  const errors = [];
  if (typeof text !== 'string') return { rows, errors: [{ line: 0, error: 'Paste a list of names' }] };
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const match =
      line.match(/^(.+?)\s*[,;|\t]\s*(\+?\d[\d\s().-]*)$/) ||
      line.match(/^(.+?)\s+[-–]?\s*(\+?\d[\d\s().-]{6,})$/);
    if (!match) {
      errors.push({ line: index + 1, error: 'Use "Name, WhatsApp number" on each line' });
      return;
    }
    const name = match[1].trim().replace(/\s+/g, ' ');
    const phone = normalisePhone(match[2]);
    if (phone.error) errors.push({ line: index + 1, error: phone.error });
    else rows.push({ name, whatsapp: phone.e164 });
  });
  return { rows, errors };
}
