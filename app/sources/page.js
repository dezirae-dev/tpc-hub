import Link from 'next/link';
import { getAds } from '../../lib/meta';
import { getLeads, uncontacted } from '../../lib/fub';
import Refresh from '../../components/Refresh';
import { Sample, money, ago, PageHead } from '../../components/Bits';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sources & costs · TPC Hub' };

export default async function Sources({ searchParams }) {
  const sp = await searchParams, days = Number(sp?.days) === 30 ? 30 : 7;
  const [a, l] = await Promise.all([getAds(days), getLeads(30)]);
  const target = Number(process.env.CPL_TARGET || 60), by = {};
  for (const x of l.leads) { by[x.source] = by[x.source] || { n: 0, contacted: 0 }; by[x.source].n++; if (!uncontacted(x)) by[x.source].contacted++; }
  const ads = [...a.ads].sort((x, y) => y.spend - x.spend);
  const totS = ads.reduce((n, x) => n + x.spend, 0), totL = ads.reduce((n, x) => n + x.leads, 0), cpl = totL ? totS / totL : null;
  const maxCpl = Math.max(target * 2, ...ads.map(x => x.cpl || 0));
  const problem = ads.filter(x => (x.spend >= 40 && !x.leads) || x.cpl > target * 1.5).length;
  const srcMax = Math.max(1, ...Object.values(by).map(v => v.n));
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="Sources & costs" sub={`Where leads come from and what each one costs. Target is ${money(target)} per lead.`}>
        <Sample live={a.live && l.live} />
        <Refresh at={[a.at, l.at].filter(Boolean).sort()[0] || null} stale={a.stale || l.stale} />
        <div className="seg">{[7, 30].map(d => <Link key={d} href={`/sources?days=${d}`} className={days === d ? 'on' : ''}>Last {d} days</Link>)}</div>
        <a className="btn sec" href="https://adsmanager.facebook.com/adsmanager/manage/ads" target="_blank" rel="noopener">Open Ads Manager</a>
      </PageHead>
      {a.error && <div className="card alert" style={{ fontSize: 13 }}><b>{a.missing ? 'Meta numbers could not load.' : `Meta isn’t answering, so these ad numbers are from ${ago(a.at)}.`}</b> {a.error} <a href="/connections">How to fix</a></div>}
      {l.error && <div className="card alert" style={{ fontSize: 13 }}><b>Follow Up Boss isn’t answering{l.at ? `; lead sources are from ${ago(l.at)}` : ''}.</b> {l.error}</div>}
      <div className="stats">
        <div className="stat"><div className="n">{a.missing ? '–' : money(totS)}</div><div className="l">Spend, last {days} full days</div></div>
        <div className="stat"><div className="n">{a.missing ? '–' : totL}</div><div className="l">Leads from ads (Meta count)</div></div>
        <div className="stat"><div className="n">{cpl ? money(cpl) : '–'}</div><div className="l">Cost per lead</div>{cpl && <div className={'d ' + (cpl <= target ? 'up' : 'dn')}>{cpl <= target ? 'Under target' : `${money(cpl - target)} over target`}</div>}</div>
        <div className="stat"><div className="n">{problem}</div><div className="l">Ad{problem === 1 ? '' : 's'} needing attention</div></div>
      </div>
      <section className="card flush"><div className="chead" style={{ padding: '18px 22px 0' }}><h2>Ads</h2><span className="sub">Sorted by spend</span></div>
        <div className="scroll"><table><thead><tr><th>Ad</th><th>Campaign</th><th className="num">Spend</th><th className="num">Leads</th><th style={{ width: 240 }}>Cost per lead vs {money(target)}</th><th></th></tr></thead><tbody>
          {ads.map(x => {
            const lvl = (x.spend >= 40 && !x.leads) || x.cpl > target * 1.5 ? 'red' : x.cpl > target ? 'warn' : '';
            return <tr key={x.id}>
              <td><div style={{ fontWeight: 500 }}>{x.name}</div><div className="faint" style={{ fontSize: 12 }}>{x.status === 'ACTIVE' ? 'Active' : (x.status || '').toLowerCase().replace(/_/g, ' ')}</div></td>
              <td className="sub">{x.campaign} › {x.adset}</td>
              <td className="num">{money(x.spend)}</td><td className="num">{x.leads}</td>
              <td><div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><div className={'bar ' + lvl} style={{ flex: 1, position: 'relative' }}><i style={{ width: (x.cpl ? Math.min(100, (x.cpl / maxCpl) * 100) : x.spend >= 40 ? 100 : 0) + '%' }} /><span style={{ position: 'absolute', left: (target / maxCpl) * 100 + '%', top: -3, bottom: -3, width: 2, background: 'var(--fg)', opacity: .35 }} /></div>
                <span style={{ width: 64, textAlign: 'right', fontWeight: 500, color: lvl === 'red' ? 'var(--red)' : lvl ? 'var(--warn)' : 'inherit' }}>{x.cpl ? money(x.cpl) : x.spend >= 40 ? 'No leads' : '–'}</span></div></td>
              <td className="num"><a className="btn ghost mini" href={`https://adsmanager.facebook.com/adsmanager/manage/ads?selected_ad_ids=${x.id}`} target="_blank" rel="noopener">Open</a></td>
            </tr>;
          })}
          <tr className="total"><td>Total</td><td></td><td className="num">{money(totS)}</td><td className="num">{totL}</td><td>{cpl ? money(cpl) + ' average' : ''}</td><td></td></tr>
        </tbody></table></div></section>
      <section className="card"><div className="chead"><h2>Lead sources</h2><span className="sub">Follow Up Boss, last 30 days</span></div>
        {Object.entries(by).sort((x, y) => y[1].n - x[1].n).map(([s, v]) => { const rate = Math.round((v.contacted / v.n) * 100); return (
          <div className="li" key={s} style={{ alignItems: 'center' }}>
            <div style={{ width: 220, fontWeight: 500 }}>{s}</div>
            <div style={{ flex: 1 }}><div className="bar"><i style={{ width: (v.n / srcMax) * 100 + '%' }} /></div></div>
            <div style={{ width: 70, textAlign: 'right' }}>{v.n} lead{v.n === 1 ? '' : 's'}</div>
            <div style={{ width: 120, textAlign: 'right' }} className={rate < 70 ? 'dn' : 'sub'}>{rate}% contacted</div>
          </div>); })}
        {!Object.keys(by).length && <div className="empty">No leads in the last 30 days.</div>}
        <div className="sub" style={{ marginTop: 10 }}>floridaluxurycondos.com leads are tracked on their own because Jordana pays per lead from that site.</div>
      </section>
    </div>
  );
}
