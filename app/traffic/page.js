import { getTraffic } from '../../lib/ga4';
import { Sample, Delta, pct, ago, PageHead } from '../../components/Bits';
import Refresh from '../../components/Refresh';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Traffic · TPC Hub' };
const SITE = 'https://www.floridaluxurycondos.com';

export default async function Traffic() {
  const t = await getTraffic();
  const wk = t.days.slice(-7), pw = t.days.slice(0, 7);
  const s7 = wk.reduce((n, d) => n + d.sessions, 0), u7 = wk.reduce((n, d) => n + (d.users || 0), 0), prev = t.prev?.sessions || pw.reduce((n, d) => n + d.sessions, 0);
  const max = Math.max(1, ...t.days.map(d => d.sessions)), chMax = Math.max(1, ...t.channels.map(c => c.sessions)), pgMax = Math.max(1, ...t.pages.map(p => p.views));
  const best = t.days.reduce((a, b) => (b.sessions > a.sessions ? b : a), t.days[0] || { sessions: 0 });
  const label = d => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="Traffic" sub="floridaluxurycondos.com and thepremierconnection.com, from Google Analytics."><Sample live={t.live} /><Refresh at={t.at} stale={t.stale} /><a className="btn sec" href="https://analytics.google.com/" target="_blank" rel="noopener">Open Google Analytics</a></PageHead>
      {t.error && <div className="card alert" style={{ fontSize: 13 }}><b>{t.missing ? 'Google Analytics could not load.' : `Google Analytics isn’t answering, so these numbers are from ${ago(t.at)}.`}</b> {t.error} <a href="/connections">How to fix</a></div>}
      <div className="stats">
        <div className="stat"><div className="n">{s7.toLocaleString()}</div><div className="l">Sessions, last 7 full days</div><Delta v={pct(s7, prev)} /></div>
        <div className="stat"><div className="n">{u7.toLocaleString()}</div><div className="l">Visitors, last 7 full days</div></div>
        <div className="stat"><div className="n">{Math.round(s7 / 7).toLocaleString()}</div><div className="l">Sessions per day</div></div>
        <div className="stat"><div className="n">{best?.sessions?.toLocaleString() || '–'}</div><div className="l">Best day{best?.date ? `, ${new Date(best.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}` : ''}</div></div>
      </div>
      <section className="card"><div className="chead"><h2>Sessions, last 14 days</h2><span className="sub">Full days through yesterday · darker bars are the last 7</span></div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180, paddingTop: 18 }}>
          {t.days.map((d, i) => <div key={d.date} title={`${label(d.date)}: ${d.sessions} sessions`} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
            <span className="faint" style={{ fontSize: 11 }}>{d.sessions}</span>
            <div style={{ width: '100%', height: (d.sessions / max) * 100 + '%', minHeight: 2, background: 'var(--accent)', opacity: i >= t.days.length - 7 ? .95 : .4, borderRadius: '5px 5px 2px 2px' }} />
          </div>)}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>{t.days.map(d => <div key={d.date} className="faint" style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>{label(d.date)}</div>)}</div>
      </section>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(340px,1fr))', gap: 18 }}>
        <section className="card"><div className="chead"><h2>Where visitors come from</h2><span className="sub">Last 7 days</span></div>
          {t.channels.map(c => <div className="li" key={c.name} style={{ alignItems: 'center' }}><div style={{ width: 140, fontWeight: 500 }}>{c.name}</div><div style={{ flex: 1 }}><div className="bar"><i style={{ width: (c.sessions / chMax) * 100 + '%' }} /></div></div><div style={{ width: 60, textAlign: 'right' }}>{c.sessions.toLocaleString()}</div></div>)}
        </section>
        <section className="card"><div className="chead"><h2>Top pages</h2><span className="sub">Views, last 7 days</span></div>
          {t.pages.map(p => <div className="li" key={p.path} style={{ alignItems: 'center' }}><a href={SITE + p.path} target="_blank" rel="noopener" style={{ width: 230, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--fg)', textDecoration: 'none', fontWeight: 500 }} title={p.path}>{p.path}</a><div style={{ flex: 1 }}><div className="bar"><i style={{ width: (p.views / pgMax) * 100 + '%' }} /></div></div><div style={{ width: 60, textAlign: 'right' }}>{p.views.toLocaleString()}</div></div>)}
        </section>
      </div>
    </div>
  );
}
