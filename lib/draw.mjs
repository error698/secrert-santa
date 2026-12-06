// Secret Santa draw core.
//
// A draw is one closed loop: everyone gives to the next person in a random
// order, so nobody draws themselves, nobody is drawn twice, and no two people
// simply swap. Randomness comes from Node's CSPRNG (crypto.randomInt).
//
// This module has no I/O, so the same code can run on the server, where the
// real draw must happen, and in tests.

import { randomInt } from 'node:crypto';

const MAX_ATTEMPTS = 200;

export function validateParticipants(ids) {
  if (!Array.isArray(ids)) throw new TypeError('participants must be an array');
  if (ids.length < 3) throw new RangeError('at least 3 participants are needed');
  for (const id of ids) {
    if (typeof id !== 'string' || id.length === 0) {
      throw new TypeError('participant ids must be non-empty strings');
    }
  }
  if (new Set(ids).size !== ids.length) throw new RangeError('participant ids must be unique');
}
//random comment

// Throws unless `draw` (a Map giver -> recipient) is a valid Secret Santa draw
// over `ids`: every person gives once, receives once, never themselves, and all
// of them form a single loop.
export function checkDraw(ids, draw) {
  const n = ids.length;
  if (draw.size !== n) throw new Error('draw must have one entry per participant');
  const received = new Set();
  for (const id of ids) {
    const to = draw.get(id);
    if (to === undefined) throw new Error(`${id} has no recipient`);
    if (to === id) throw new Error(`${id} drew themselves`);
    if (!draw.has(to)) throw new Error(`${to} is not a participant`);
    if (received.has(to)) throw new Error(`${to} is drawn twice`);
    received.add(to);
  }
  // follow the chain from the first person: it must visit everyone before returning
  let current = ids[0];
  for (let steps = 0; steps < n; steps++) {
    current = draw.get(current);
    if (steps < n - 1 && current === ids[0]) throw new Error('draw splits into smaller loops');
  }
  if (current !== ids[0]) throw new Error('draw is not a single loop');
}

// Fisher-Yates over the indices, then link each index to the next one in the
// order. Every ordering gives exactly one loop, so all loops are equally likely.
function randomLoop(n, rand) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = rand(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const next = new Array(n);
  for (let k = 0; k < n; k++) next[order[k]] = order[(k + 1) % n];
  return next;
}

// Draw a fresh Secret Santa for `ids`.
//   avoid: optional Map of an earlier draw. A redraw must not repeat any of its
//          pairings, so the new draw shares no giver->recipient link with it.
//   rand:  injectable generator (n) => integer in [0, n), for tests only.
export function drawSecretSanta(ids, { avoid = null, rand = (n) => randomInt(n) } = {}) {
  validateParticipants(ids);
  const n = ids.length;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const next = randomLoop(n, rand);
    if (avoid && next.some((to, i) => avoid.get(ids[i]) === ids[to])) continue;
    const draw = new Map(ids.map((id, i) => [id, ids[next[i]]]));
    checkDraw(ids, draw); // defence in depth: never hand out an invalid draw
    return draw;
  }
  throw new Error('could not produce a new draw that avoids the previous pairings');
}
