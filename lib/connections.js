// One place that answers "is every connection working, and if not, what do I do?"
import { getHealth, ping, del, get, persistent } from './store';
import { getSyncInfo, syncMeta } from './metaSync';
import { getAds, metaAccounts } from './meta';
import { getLeads } from './fub';
import { getTraffic } from './ga4';

const VERCEL_ENV = 'Vercel > tpc-hub > Settings > Environment Variables';
export const FIX = {
  meta: `Business Settings > Users > System users > Generate new token (scopes ads_read, ads_management, leads_retrieval; asset: ad account ${metaAccounts()[0]}). Paste it into META_ACCESS_TOKEN in ${VERCEL_ENV}, for Production and Preview, then press Refresh here after the next deploy.`,
  fub: `Follow Up Boss > Admin > API > Create API key. Paste it into FUB_API_KEY in ${VERCEL_ENV}.`,
  ga4: `In Google Analytics > Admin > Property access management, give the service account email (client_email in GA4_SERVICE_ACCOUNT_JSON) Viewer access. GA4_PROPERTY_ID must be the numeric property ID.`,
  kv: 'Vercel > tpc-hub > Storage: reconnect the Upstash Redis store to this project.',
  slack: `Add SLACK_BOT_TOKEN (a bot token from api.slack.com/apps, scope chat:write, bot invited to the channel) in ${VERCEL_ENV}.`,
  cron: `Add CRON_SECRET (any long random string) in ${VERCEL_ENV}, Production.`,
};

export async function connectionStatus() {
  const [meta, fub, ga4, sync] = await Promise.all([getHealth('meta'), getHealth('fub'), getHealth('ga4'), getSyncInfo()]);
  const row = (key, name, configured, h, extra = {}) => ({
    key, name, configured,
    ok: configured ? (h ? h.ok : null) : false,
    at: h?.at || null, lastOk: h?.ok ? h.at : h?.lastOk || null,
    error: !configured ? 'Not set up: the hub shows sample data.' : h && !h.ok ? h.error : null,
    fix: FIX[key], ...extra,
  });
  return [
    row('meta', 'Meta ads', !!process.env.META_ACCESS_TOKEN, meta, { feeds: 'Ad spend, cost per lead, ad alerts, ad approval Live/Past status' }),
    row('fub', 'Follow Up Boss', !!process.env.FUB_API_KEY, fub, { feeds: 'Leads, call list, uncontacted alerts' }),
    row('ga4', 'Google Analytics', !!(process.env.GA4_PROPERTY_ID && process.env.GA4_SERVICE_ACCOUNT_JSON), ga4, { feeds: 'Traffic page, site sessions' }),
    { key: 'cron', name: 'Nightly sync', configured: !!process.env.CRON_SECRET, ok: !!process.env.CRON_SECRET, at: sync?.at || null, lastOk: sync?.ok ? sync.at : sync?.lastOk || null, error: process.env.CRON_SECRET ? null : 'CRON_SECRET is missing, so Vercel’s nightly job is refused.', fix: FIX.cron, feeds: 'Keeps numbers current overnight when nobody has the hub open' },
    { key: 'slack', name: 'Slack alerts', configured: !!process.env.SLACK_BOT_TOKEN, ok: !!process.env.SLACK_BOT_TOKEN, error: process.env.SLACK_BOT_TOKEN ? null : 'Not set up: approvals won’t ping Slack.', fix: FIX.slack, feeds: 'Pings when ads are approved or sent back' },
  ];
}
export async function storageStatus() { const p = await ping(); return { key: 'kv', name: 'Hub storage', configured: true, ok: p.ok, error: p.error || null, fix: FIX.kv, feeds: 'Everything you save: approvals, tasks, activity' }; }

// Count of broken data connections, for the sidebar dot.
export async function brokenCount() {
  const [m, f, g] = await Promise.all(['meta', 'fub', 'ga4'].map(k => get('health:' + k, null)));
  let n = 0;
  if (process.env.META_ACCESS_TOKEN && m && !m.ok) n++;
  if (process.env.FUB_API_KEY && f && !f.ok) n++;
  if (process.env.GA4_PROPERTY_ID && g && !g.ok) n++;
  if (!persistent) n++;
  return n;
}

// Pull everything fresh from the sources right now (Refresh button and nightly cron).
export async function refreshAll() {
  await del('cache:meta-ads-last_7d', 'cache:meta-ads-last_30d', 'cache:fub-leads-90', 'cache:ga4').catch(() => {});
  const [, , , , sync] = await Promise.all([
    getAds(7, { force: true }), getAds(30, { force: true }), getLeads(90, { force: true }), getTraffic({ force: true }),
    process.env.META_ACCESS_TOKEN ? syncMeta() : null,
  ]);
  return { at: Date.now(), sync };
}
