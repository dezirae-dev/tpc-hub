import { cached } from './store';
import { sampleAds } from './sample';
const G = 'https://graph.facebook.com/' + (process.env.META_API_VERSION || 'v25.0');

export async function getAds(days = 7) {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) return { live: false, ads: sampleAds };
  const accts = (process.env.META_AD_ACCOUNT_IDS || '3084700401866377').split(',').map(s => s.trim()).filter(Boolean);
  try { return await cached('meta-ads-' + days, 600, async () => {
    const out = [];
    for (const a of accts) {
      const ins = await fetch(`${G}/act_${a}/insights?level=ad&date_preset=${days <= 7 ? 'last_7d' : 'last_30d'}&fields=ad_id,ad_name,adset_name,campaign_name,spend,actions&limit=200&access_token=${token}`, { cache: 'no-store' }).then(r => r.json());
      const ads = await fetch(`${G}/act_${a}/ads?fields=id,effective_status&limit=500&access_token=${token}`, { cache: 'no-store' }).then(r => r.json());
      // Never cache an error as if it were real (empty) data.
      const err = ins.error || ads.error;
      if (err) console.error('[meta] full error', JSON.stringify(err));
      if (err) throw new Error(err.code === 190 ? 'Meta access token expired or revoked. Add a new META_ACCESS_TOKEN in Vercel.' : `Meta API error: ${err.message || 'unknown'} (code ${err.code}${err.error_subcode ? '/' + err.error_subcode : ''}${err.fbtrace_id ? ', trace ' + err.fbtrace_id : ''})`);
      const st = Object.fromEntries((ads.data || []).map(x => [x.id, x.effective_status]));
      for (const r of ins.data || []) {
        const leads = Number((r.actions || []).find(x => x.action_type === 'lead')?.value || 0);
        const spend = Number(r.spend || 0);
        out.push({ id: r.ad_id, name: r.ad_name, campaign: r.campaign_name, adset: r.adset_name, status: st[r.ad_id] || '', spend, leads, cpl: leads ? spend / leads : null });
      }
    }
    return { live: true, ads: out };
  }); } catch (e) {
    console.error('[meta]', e.message);
    return { live: true, ads: [], error: e.message };
  }
}
