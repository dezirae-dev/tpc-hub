import { fresh } from './store';
import { sampleLeads } from './sample';

const WINDOW = 90; // one fetch covers every page (Today 30d, Leads up to 90d); each view filters it.

// "Not contacted yet": FUB's own contacted flag when it's there, otherwise no activity logged.
export const uncontacted = l => (l.contacted == null ? !l.lastActivity : !l.contacted);

export async function getLeads(days = 30, { force = false } = {}) {
  const key = process.env.FUB_API_KEY;
  const cut = Date.now() - days * 864e5, within = ls => ls.filter(l => new Date(l.created).getTime() >= cut);
  if (!key) return { live: false, leads: within(sampleLeads) };
  const r = await fresh('fub-leads-' + WINDOW, 300, async () => {
    const headers = { Authorization: 'Basic ' + Buffer.from(key + ':').toString('base64'), 'X-System': process.env.FUB_SYSTEM || 'TPCHub' };
    if (process.env.FUB_SYSTEM_KEY) headers['X-System-Key'] = process.env.FUB_SYSTEM_KEY;
    const since = Date.now() - WINDOW * 864e5, leads = [], tagName = process.env.FUB_TAG || 'TPC Lead', tag = tagName.toLowerCase();
    const fields = 'id,name,created,source,stage,assignedTo,lastActivity,contacted,tags,phones,emails';
    outer: for (let offset = 0; offset < 5000; offset += 100) {
      let res;
      try { res = await fetch(`https://api.followupboss.com/v1/people?limit=100&offset=${offset}&sort=-created&tags=${encodeURIComponent(tagName)}&fields=${fields}`, { headers, cache: 'no-store' }); }
      catch (e) { throw new Error('Could not reach Follow Up Boss: ' + (e.cause?.code || e.message)); }
      if (res.status === 401 || res.status === 403) throw new Error(`Follow Up Boss rejected the API key (HTTP ${res.status}). Create a new key in FUB > Admin > API and paste it into FUB_API_KEY in Vercel.`);
      if (!res.ok) throw new Error('Follow Up Boss HTTP ' + res.status);
      const rows = (await res.json()).people || [];
      for (const p of rows) {
        if (new Date(p.created).getTime() < since) break outer;
        if (!(p.tags || []).some(t => String(t).toLowerCase() === tag)) continue;
        leads.push({ id: p.id, name: p.name, created: p.created, source: p.source || 'Unknown', stage: p.stage, assignedTo: p.assignedTo || '', lastActivity: p.lastActivity || null, contacted: p.contacted == null ? null : !!Number(p.contacted), tags: p.tags || [], phone: p.phones?.[0]?.value || '', email: p.emails?.[0]?.value || '' });
      }
      if (rows.length < 100) break;
    }
    return { leads: leads.sort((a, b) => new Date(b.created) - new Date(a.created)) };
  }, 'fub', force);
  return { live: true, leads: within(r.v?.leads || []), at: r.at, stale: !!r.stale, error: r.error || null, missing: r.v == null };
}
