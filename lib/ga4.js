import { createSign } from 'node:crypto';
import { fresh } from './store';
import { sampleTraffic } from './sample';

async function token(sa) {
  const now = Math.floor(Date.now() / 1000);
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const unsigned = b({ alg: 'RS256', typ: 'JWT' }) + '.' + b({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key, 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + unsigned + '.' + sig });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) throw new Error('Google rejected the GA4 service account (' + (j.error_description || j.error || r.status) + '). Check GA4_SERVICE_ACCOUNT_JSON in Vercel.');
  return j.access_token;
}
async function report(prop, t, body) {
  const r = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${prop}:runReport`, { method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 403) throw new Error('GA4 says the service account has no access to property ' + prop + '. In Google Analytics > Admin > Property access, add the service account email as a Viewer.');
  if (!r.ok) throw new Error('GA4 HTTP ' + r.status);
  return (await r.json()).rows || [];
}
// GA4 leaves out days with no sessions; put them back as zeros so "last 7 days" is always 7 calendar days.
function fillDays(rows) {
  const by = Object.fromEntries(rows.map(r => [r.dimensionValues[0].value.replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), { sessions: +r.metricValues[0].value, users: +r.metricValues[1].value }]));
  const y = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' }) + 'T12:00:00Z');
  return Array.from({ length: 14 }, (_, i) => { const d = new Date(y); d.setUTCDate(d.getUTCDate() - 14 + i); const k = d.toISOString().slice(0, 10); return { date: k, sessions: by[k]?.sessions || 0, users: by[k]?.users || 0 }; });
}
// Full days only (yesterday and the 6 days before), compared with the 7 days before that, so a half-finished today never reads as a drop.
export async function getTraffic({ force = false } = {}) {
  const prop = process.env.GA4_PROPERTY_ID, raw = process.env.GA4_SERVICE_ACCOUNT_JSON;
  if (!prop || !raw) return { live: false, ...sampleTraffic };
  const res = await fresh('ga4', 900, async () => {
    const t = await token(JSON.parse(raw));
    const m = [{ name: 'sessions' }, { name: 'totalUsers' }];
    const [daily, ch, pg, prev] = await Promise.all([
      report(prop, t, { dateRanges: [{ startDate: '14daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'date' }], metrics: m, orderBys: [{ dimension: { dimensionName: 'date' } }] }),
      report(prop, t, { dateRanges: [{ startDate: '7daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'sessionDefaultChannelGroup' }], metrics: [{ name: 'sessions' }] }),
      report(prop, t, { dateRanges: [{ startDate: '7daysAgo', endDate: 'yesterday' }], dimensions: [{ name: 'pagePath' }], metrics: [{ name: 'screenPageViews' }], limit: 8, orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }] }),
      report(prop, t, { dateRanges: [{ startDate: '14daysAgo', endDate: '8daysAgo' }], metrics: [{ name: 'sessions' }] }),
    ]);
    return {
      days: fillDays(daily),
      channels: ch.map(r => ({ name: r.dimensionValues[0].value, sessions: +r.metricValues[0].value })),
      pages: pg.map(r => ({ path: r.dimensionValues[0].value, views: +r.metricValues[0].value })),
      prev: { sessions: +(prev[0]?.metricValues[0].value || 0) },
    };
  }, 'ga4', force);
  const v = res.v || { days: [], channels: [], pages: [], prev: { sessions: 0 } };
  return { live: true, ...v, at: res.at, stale: !!res.stale, error: res.error || null, missing: res.v == null };
}
