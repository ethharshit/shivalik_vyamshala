/**
 * Tiny in-memory TTL cache.
 *
 * Use for hot, rarely-changing read endpoints (quotes of day, pricing list,
 * branches list). Reduces DB load on read-heavy paths.
 *
 * Limitations:
 *  - In-memory only. With cluster mode, each worker has its own cache (acceptable).
 *  - For multi-server deployments, switch to Redis. This is just enough for
 *    a 1–3 server setup which suits this project.
 */

class TTLCache {
  constructor() {
    this.store = new Map();
  }

  /**
   * Get cached value, or compute + cache it.
   * @param {string} key
   * @param {number} ttlMs - time-to-live in milliseconds
   * @param {Function} compute - async function that produces the value on miss
   */
  async getOrSet(key, ttlMs, compute) {
    const now = Date.now();
    const entry = this.store.get(key);

    if (entry && entry.expiresAt > now) {
      return entry.value;
    }

    const value = await compute();
    this.store.set(key, { value, expiresAt: now + ttlMs });
    return value;
  }

  /** Manually invalidate one or all keys */
  invalidate(key) {
    if (key) this.store.delete(key);
    else this.store.clear();
  }

  /** Stats for debugging */
  size() { return this.store.size; }
}

const cache = new TTLCache();

// Periodic cleanup — run every 5 minutes, evict expired entries
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of cache.store) {
    if (entry.expiresAt < now) cache.store.delete(key);
  }
}, 5 * 60 * 1000).unref();

module.exports = cache;
