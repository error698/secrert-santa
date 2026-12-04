import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawSecretSanta, checkDraw, validateParticipants } from '../lib/draw.mjs';

const people = (n) => Array.from({ length: n }, (_, i) => `person-${i}`);

test('every draw is valid for sizes 3 to 60', () => {
  for (let n = 3; n <= 60; n++) {
    const ids = people(n);
    for (let run = 0; run < 25; run++) {
      checkDraw(ids, drawSecretSanta(ids));
    }
  }
});

test('nobody draws themselves and nobody is drawn twice', () => {
  const ids = people(12);
  for (let run = 0; run < 500; run++) {
    const draw = drawSecretSanta(ids);
    const targets = [...draw.values()];
    assert.equal(new Set(targets).size, ids.length);
    for (const id of ids) assert.notEqual(draw.get(id), id);
  }
});

test('the draw is one loop, never two smaller swaps or cycles', () => {
  const ids = people(6);
  for (let run = 0; run < 500; run++) {
    const draw = drawSecretSanta(ids);
    let current = ids[0];
    let steps = 0;
    do {
      current = draw.get(current);
      steps++;
    } while (current !== ids[0]);
    assert.equal(steps, ids.length);
  }
});

test('a degenerate random source still gives a valid draw', () => {
  const ids = people(7);
  checkDraw(ids, drawSecretSanta(ids, { rand: () => 0 }));
  checkDraw(ids, drawSecretSanta(ids, { rand: (n) => n - 1 }));
});

test('a redraw shares no pairing with the draw it replaces', () => {
  for (let n = 3; n <= 30; n++) {
    const ids = people(n);
    let previous = drawSecretSanta(ids);
    for (let run = 0; run < 50; run++) {
      const next = drawSecretSanta(ids, { avoid: previous });
      checkDraw(ids, next);
      for (const id of ids) assert.notEqual(next.get(id), previous.get(id));
      previous = next;
    }
  }
});

test('3 people: both possible loops come up about equally often', () => {
  const ids = ['a', 'b', 'c'];
  let forward = 0;
  const runs = 6000;
  for (let run = 0; run < runs; run++) {
    if (drawSecretSanta(ids).get('a') === 'b') forward++;
  }
  // a -> b -> c -> a and a -> c -> b -> a are the only two loops
  const share = forward / runs;
  assert.ok(share > 0.45 && share < 0.55, `share was ${share}`);
});

test('a redraw fails loudly when no new pairing is possible', () => {
  const ids = ['a', 'b', 'c'];
  const fixed = drawSecretSanta(ids, { rand: () => 0 });
  assert.throws(() => drawSecretSanta(ids, { rand: () => 0, avoid: fixed }), /could not produce/);
});

test('invalid participant lists are rejected', () => {
  assert.throws(() => validateParticipants(['a', 'b']), RangeError);
  assert.throws(() => validateParticipants(['a', 'a', 'b']), RangeError);
  assert.throws(() => validateParticipants(['a', '', 'b']), TypeError);
  assert.throws(() => validateParticipants(['a', 3, 'b']), TypeError);
  assert.throws(() => validateParticipants('abc'), TypeError);
  assert.throws(() => drawSecretSanta(['a', 'b']), RangeError);
});

test('checkDraw catches each kind of broken draw', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.throws(() => checkDraw(ids, new Map([['a', 'a'], ['b', 'c'], ['c', 'd'], ['d', 'b']])), /drew themselves/);
  assert.throws(() => checkDraw(ids, new Map([['a', 'b'], ['b', 'a'], ['c', 'a'], ['d', 'c']])), /drawn twice/);
  assert.throws(() => checkDraw(ids, new Map([['a', 'b'], ['b', 'a'], ['c', 'd'], ['d', 'c']])), /smaller loops/);
  assert.throws(() => checkDraw(ids, new Map([['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'x']])), /not a participant/);
});
