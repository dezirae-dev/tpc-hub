// Keeps the ad packages in step with Meta: status, spend and leads for every ad,
// plus a card for any ad built in Meta that the hub doesn't know about yet.
// Read-only against Meta. Never touches approval decisions or package revs.
import { get, set } from './store';
import { listPackages, savePackages } from './approvals';

const G = 'https://graph.facebook.com/' + (process.env.META_API_VERSION || 'v25.0');
const LIVE = new Set(['ACTIVE', 'IN_PROCESS', 'PENDING_REVIEW', 'PREAPPROVED']);
const STALE_MS = 10 * 60 * 1000;
const accounts = () => (process.env.META_AD_ACCOUNT_IDS || '3084700401866377').split(',').map(s => s.trim()).filter(Boolean);

export const getSyncInfo = () => get('meta:sync', null);

async function graph(url) {
  const r = await fetch(url, { cache: 'no-store' });
  const j = await r.json().catch(() => ({}));
  if (j.error) {
    const e = j.error;
    console.error('[meta-sync] full error', JSON.stringify(e));
    const expired = e.code === 190 || /expired|session/i.test(e.message || '');
    throw new Error(expired ? `Meta access token expired or revoked. Add a new META_ACCESS_TOKEN in Vercel. (${e.message})` : `Meta API error: ${e.message || 'unknown'} (code ${e.code}${e.error_subcode ? '/' + e.error_subcode : ''}${e.fbtrace_id ? ', trace ' + e.fbtrace_id : ''})`);
  }
  if (!r.ok) throw new Error(`Meta API HTTP ${r.status}`);
  return j;
}

async function fetchAds(token) {
  const out = [];
  for (const a of accounts()) {
    let url = `${G}/act_${a}/ads?fields=id,name,effective_status,created_time,campaign{name},adset{name},insights.date_preset(maximum){spend,actions}&limit=200&access_token=${token}`;
    while (url) {
      const j = await graph(url);
      for (const x of j.data || []) {
        const ins = x.insights?.data?.[0] || {};
        const leads = Number((ins.actions || []).find(y => y.action_type === 'lead')?.value || 0);
        out.push({ id: x.id, account: a, name: x.name, status: x.effective_status, created: x.created_time, campaign: x.campaign?.name || '', adset: x.adset?.name || '', spend: Number(ins.spend || 0), leads });
      }
      url = j.paging?.next || null;
    }
  }
  return out;
}

const adIdsOf = p => [...new Set([p.adId, ...(p.metaAds || []).map(m => m.adId)].filter(Boolean).map(String))];

export async function syncMeta() {
  const token = process.env.META_ACCESS_TOKEN;
  const started = Date.now();
  if (!token) {
    const info = { at: started, ok: false, error: 'META_ACCESS_TOKEN is not set in Vercel.' };
    await set('meta:sync', info); return info;
  }
  try {
    const ads = await fetchAds(token);
    const byId = new Map(ads.map(a => [a.id, a]));
    const pkgs = await listPackages();
    const today = new Date().toISOString().slice(0, 10);
    const seen = new Set();
    let changed = 0;

    for (const p of pkgs) {
      const mine = adIdsOf(p).map(id => byId.get(id)).filter(Boolean);
      if (!mine.length) continue;
      mine.forEach(a => seen.add(a.id));
      const state = mine.some(a => LIVE.has(a.status)) ? 'active' : 'inactive';
      const stats = { asOf: today, spend: +mine.reduce((n, a) => n + a.spend, 0).toFixed(2), leads: mine.reduce((n, a) => n + a.leads, 0) };
      const metaStatus = mine.map(a => a.status).join(', ');
      if (p.state !== state || JSON.stringify(p.stats) !== JSON.stringify(stats) || p.metaStatus !== metaStatus) {
        Object.assign(p, { state, stats, metaStatus, syncedAt: started });
        if (state === 'active' && !p.liveAt) p.liveAt = mine.map(a => a.created).sort()[0]?.slice(0, 10);
        changed++;
      }
    }

    // Ads in Meta with no card in the hub get an imported card.
    for (const a of ads) {
      if (seen.has(a.id) || a.status === 'DELETED' || a.status === 'ARCHIVED') continue;
      pkgs.push({
        id: 'ad-' + a.id, adId: a.id, metaAds: [{ adId: a.id, label: 'A' }], imported: true,
        title: a.name, campaign: a.campaign, adset: a.adset, created: a.created.slice(0, 10), liveAt: a.created.slice(0, 10),
        summary: `${a.campaign} › ${a.adset}. ${a.name}. Found in Meta by the hub's sync.`,
        state: LIVE.has(a.status) ? 'active' : 'inactive', metaStatus: a.status,
        stats: { asOf: today, spend: +a.spend.toFixed(2), leads: a.leads },
        cards: [], copy: [], creatives: [], previews: [], rev: 1, syncedAt: started,
      });
      changed++;
    }

    if (changed) await savePackages(pkgs);
    const info = { at: started, ok: true, ads: ads.length, live: ads.filter(a => LIVE.has(a.status)).length, changed };
    await set('meta:sync', info);
    return info;
  } catch (e) {
    const prev = (await getSyncInfo()) || {};
    const info = { at: started, ok: false, error: String(e.message || e), lastOk: prev.ok ? prev.at : prev.lastOk || null };
    await set('meta:sync', info);
    console.error('[meta-sync]', info.error);
    return info;
  }
}

// Called on page/API loads so the hub is current whenever someone looks at it.
export async function syncIfStale(maxAgeMs = STALE_MS) {
  const info = await getSyncInfo();
  if (info && Date.now() - info.at < maxAgeMs) return info;
  const lock = await get('meta:sync:lock');
  if (lock && Date.now() - lock < 60_000) return info;
  await set('meta:sync:lock', Date.now());
  return syncMeta();
}
