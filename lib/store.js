// Tiny key-value store. Uses Upstash Redis (Vercel Storage) when configured, otherwise memory (resets on restart).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const mem = globalThis.__tpcmem || (globalThis.__tpcmem = new Map());
export const persistent = !!(URL_ && TOK);

async function cmd(args) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/json' }, body: JSON.stringify(args), cache: 'no-store' });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
export async function ping() {
  if (!persistent) return { ok: false, error: 'KV_REST_API_URL / KV_REST_API_TOKEN are not set, so data resets on every deploy.' };
  try { await cmd(['PING']); return { ok: true }; } catch (e) { return { ok: false, error: String(e.message || e) }; }
}
export async function get(key, fallback = null) {
  try {
    const v = persistent ? await cmd(['GET', key]) : mem.get(key);
    return v == null ? fallback : (typeof v === 'string' ? JSON.parse(v) : v);
  } catch { return fallback; }
}
export async function set(key, val) {
  const s = JSON.stringify(val);
  if (persistent) await cmd(['SET', key, s]); else mem.set(key, s);
  return val;
}
export async function del(...keys) {
  if (!keys.length) return;
  if (persistent) await cmd(['DEL', ...keys]); else keys.forEach(k => mem.delete(k));
}

// Connection health, one record per source: { ok, at, error, lastOk }
export const SOURCES = ['meta', 'fub', 'ga4'];
export async function markHealth(source, ok, error) {
  try {
    const prev = (await get('health:' + source)) || {};
    const now = Date.now();
    await set('health:' + source, ok ? { ok: true, at: now, lastOk: now } : { ok: false, at: now, error: String(error || 'unknown error'), lastOk: prev.ok ? prev.at : prev.lastOk || null });
  } catch {}
}
export const getHealth = source => get('health:' + source, null);

// Cache with a fallback: if the live call fails, keep serving the last good value and say how old it is.
// Returns { v, at, stale, error }. Errors are never cached as if they were real (empty) data.
export async function fresh(key, ttlSec, fn, source, force = false) {
  const hit = await get('cache:' + key);
  if (!force && hit && Date.now() - hit.at < ttlSec * 1000) return { v: hit.v, at: hit.at };
  try {
    const v = await fn(), at = Date.now();
    await set('cache:' + key, { at, v });
    if (source) await markHealth(source, true);
    return { v, at };
  } catch (e) {
    const error = String(e.message || e);
    console.error(`[${source || key}]`, error);
    if (source) await markHealth(source, false, error);
    return { v: hit?.v ?? null, at: hit?.at ?? null, stale: true, error };
  }
}
export async function cached(key, ttlSec, fn) {
  const r = await fresh(key, ttlSec, fn);
  if (r.error && r.v == null) throw new Error(r.error);
  return r.v;
}
