// Home Base: projects, tasks, ideas and area notes. Stored as one document in the hub's KV store,
// shaped like the original Home Base artifact's collections so its page runs unchanged.
import { get, set } from './store';
import seed from '../data/homebase-seed.json';
const K = 'homebase:store';
export const OWNER = 'Jordana';
const KINDS = ['projects', 'tasks', 'ideas', 'sections'];
export function validPath(path, id) {
  if (path === 'config') return ['taxonomy', 'access'].includes(id);
  const m = /^(vault\/j\/)?(\w+)$/.exec(path || '');
  return !!m && KINDS.includes(m[2]) && /^[\w-]{1,64}$/.test(id || '');
}
export async function load() {
  let s = await get(K, null);
  if (!s) s = await set(K, JSON.parse(JSON.stringify(seed)));
  return s;
}
export const save = s => set(K, s);
export function visibleTo(s, me) {
  if (me === OWNER) return s;
  return Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('vault/')));
}
export async function overdueTasks() {
  const s = await load(), today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }), out = [];
  for (const [path, docs] of Object.entries(s)) {
    if (!/(^|\/)tasks$/.test(path) || path.startsWith('vault/')) continue;
    for (const t of Object.values(docs)) if (!t.done && t.due && t.due < today) out.push(t);
  }
  return out;
}
