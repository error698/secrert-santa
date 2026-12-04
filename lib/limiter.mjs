// Small in-memory sliding-window limiter, keyed by client address.
// Good enough for one server process; use a shared store if you run several.

export function createLimiter({ windowMs, max }) {
  const hits = new Map();
  const recent = (key) => {
    const now = Date.now();
    const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
    hits.set(key, list);
    return list;
  };
  return {
    allowed(key) {
      return recent(key).length < max;
    },
    record(key) {
      const list = recent(key);
      list.push(Date.now());
    },
  };
}
