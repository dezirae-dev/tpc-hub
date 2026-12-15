import { fresh } from './store';
import { sampleAds } from './sample';
const G = 'https://graph.facebook.com/v21.0';
export const metaAccounts = () => (process.env.META_AD_ACCOUNT_IDS || '3084700401866377').split(',').map(s => s.trim()).filter(Boolean);

// Turns a Graph API error into a sentence that says what to do.
export function metaError(e = {}) {
  const m = e.message || 'unknown';
  if (e.code === 190 || /expired|session|invalid oauth/i.test(m)) return `Meta access token expired or revoked. Generate a new one and paste it into META_ACCESS_TOKEN in Vercel. (${m})`;
  if (/access blocked|blocked/i.test(m) || e.code === 200 || e.code === 10) return `Meta blocked the hub's token ("${m}"). Generate a new System User token with ads_read for ad account ${metaAccounts()[0]} and paste it into META_ACCESS_TOKEN in Vercel. If Meta says the app is restricted, clear that in the Meta app dashboard first.`;
  if (e.code === 4 || e.code === 17 || e.code === 613) return `Meta rate limit hit (${m}). It clears on its own within the hour.`;
  return 'Meta API error: ' + m;
}
export async function graph(url) {
  let r;
  try { r = await fetch(url, { cache: 'no-store' }); } catch (e) { throw new Error('Could not reach Meta: ' + (e.cause?.code || e.message)); }
  const j = await r.json().catch(() => ({}));
  if (j.error) throw new Error(metaError(j.error));
  if (!r.ok) throw new Error(`Meta API HTTP ${r.status}`);
  return j;
}

// Ad-level spend and leads for Meta's "Last 7 days" / "Last 30 days" (full days, today not included, same as Ads Manager).
export async function getAds(days = 7, { force = false } = {}) {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) return { live: false, ads: sampleAds };
  const preset = days <= 7 ? 'last_7d' : 'last_30d';
  const r = await fresh('meta-ads-' + preset, 600, async () => {
    const out = [];
    for (const a of metaAccounts()) {
      const st = {};
      let url = `${G}/act_${a}/ads?fields=id,effective_status&limit=500&access_token=${token}`;
      while (url) { const j = await graph(url); for (const x of j.data || []) st[x.id] = x.effective_status; url = j.paging?.next || null; }
      url = `${G}/act_${a}/insights?level=ad&date_preset=${preset}&fields=ad_id,ad_name,adset_name,campaign_name,spend,actions&limit=200&access_token=${token}`;
      while (url) {
        const j = await graph(url);
        for (const row of j.data || []) {
          const leads = Number((row.actions || []).find(x => x.action_type === 'lead')?.value || 0);
          const spend = Number(row.spend || 0);
          out.push({ id: row.ad_id, account: a, name: row.ad_name, campaign: row.campaign_name, adset: row.adset_name, status: st[row.ad_id] || '', spend, leads, cpl: leads ? spend / leads : null });
        }
        url = j.paging?.next || null;
      }
    }
    return { ads: out };
  }, 'meta', force);
  return { live: true, ads: r.v?.ads || [], at: r.at, stale: !!r.stale, error: r.error || null, missing: r.v == null };
}
