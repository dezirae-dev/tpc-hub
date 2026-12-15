import { after } from 'next/server';
import { getAds } from '../lib/meta';
import { getActivity } from '../lib/activity';
import { getLeads, uncontacted } from '../lib/fub';
import { getTraffic } from '../lib/ga4';
import { load, overdueTasks } from '../lib/homebase';
import { listPackages, listDecisions, withStatus } from '../lib/approvals';
import { listPosts } from '../lib/content';
import { syncIfStale } from '../lib/metaSync';
import { buildFlags } from '../lib/flags';
import { who, boardName, isMine } from '../lib/user';
import { money, ago, pct, Sample, Delta, Spark, Flag } from '../components/Bits';
import Refresh from '../components/Refresh';
import YourDay from './YourDay';
export const dynamic = 'force-dynamic';

const nyDate = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'America/New_York' });

export default async function Today() {
  const me = await who();
  const [a, l, t, overdue, pk, dc, posts, hb, act] = await Promise.all([getAds(7), getLeads(30), getTraffic(), overdueTasks().catch(() => []), listPackages(), listDecisions(), listPosts().catch(() => []), load(), getActivity(8)]);
  // Keep ad cards in step with Meta after the page is sent (never slows the page down).
  if (process.env.META_ACCESS_TOKEN) after(() => syncIfStale().catch(() => {}));
  const approvals = withStatus(pk, dc);

  const down = [
    a.error && { name: 'Meta ads', feeds: 'Ad spend and cost per lead', stale: a.at ? ago(a.at) : null },
    l.error && { name: 'Follow Up Boss', feeds: 'Leads and the call list', stale: l.at ? ago(l.at) : null },
    t.error && { name: 'Google Analytics', feeds: 'Site traffic numbers', stale: t.at ? ago(t.at) : null },
  ].filter(Boolean);
  const flags = buildFlags({ ads: a.ads, leads: l.leads, traffic: t, overdue, approvals, down });
  const fix = flags.filter(f => f.level === 'red'), watch = flags.filter(f => f.level !== 'red');

  // Home Base: everything tagged with my name
  const mine = boardName(me), today = nyDate();
  const spaces = Object.entries(hb).filter(([k]) => me === 'Jordana' || !k.startsWith('vault/'));
  const projects = spaces.filter(([k]) => /(^|\/)projects$/.test(k)).flatMap(([k, d]) => Object.entries(d).map(([id, p]) => ({ id, path: k, ...p })));
  const pmap = Object.fromEntries(projects.map(p => [p.id, p]));
  const tasks = spaces.filter(([k]) => /(^|\/)tasks$/.test(k)).flatMap(([k, d]) => Object.entries(d).map(([id, x]) => ({ id, path: k, ...x })))
    .filter(x => !x.done && x.owner === mine && pmap[x.projectId])
    .map(x => ({ ...x, project: pmap[x.projectId].title }))
    .sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999'));
  const nowProjects = projects.filter(p => !p.done && p.owner === mine && p.priority === 'Now').sort((x, y) => (x.target || '9999').localeCompare(y.target || '9999'))
    .map(p => ({ id: p.id, title: p.title, target: p.target || '', path: p.path }));
  const myProjects = projects.filter(p => !p.done && (p.owner === mine || !p.owner)).map(p => ({ id: p.id, title: p.title, path: p.path }));

  // What's waiting on me
  const now = Date.now();
  const callList = l.leads.filter(x => uncontacted(x) && now - new Date(x.created) < 3 * 864e5 && (isMine(x.assignedTo, me) || !x.assignedTo))
    .slice(0, 5).map(x => ({ id: x.id, name: x.name, source: x.source, created: x.created, phone: x.phone || '', unassigned: !x.assignedTo }));
  const waiting = [];
  if (me === 'Jordana') {
    const n = approvals.filter(p => p.status === 'pending').length, c = posts.filter(p => p.status === 'pending').length;
    if (n) waiting.push({ n, t: `ad${n > 1 ? 's' : ''} to approve`, href: '/approvals', b: 'Review ads' });
    if (c) waiting.push({ n: c, t: `post${c > 1 ? 's' : ''} to review`, href: '/content', b: 'Review posts' });
  } else {
    const n = approvals.filter(p => p.status === 'changes').length, c = posts.filter(p => p.status === 'changes').length;
    if (n) waiting.push({ n, t: `ad${n > 1 ? 's' : ''} with changes from Jordana`, href: '/approvals?tab=changes', b: 'See changes' });
    if (c) waiting.push({ n: c, t: `post${c > 1 ? 's' : ''} with changes from Jordana`, href: '/content', b: 'Open content' });
  }

  // Numbers, this week vs last
  const inDays = (x, a0, b0) => { const d = now - new Date(x.created); return d >= a0 * 864e5 && d < b0 * 864e5; };
  const wk = l.leads.filter(x => inDays(x, 0, 7)).length, lw = l.leads.filter(x => inDays(x, 7, 14)).length;
  const leadSpark = Array.from({ length: 7 }, (_, i) => l.leads.filter(x => inDays(x, 6 - i, 7 - i)).length);
  const noAds = a.missing, noLeads = l.missing, noTraffic = t.missing;
  const spend = a.ads.reduce((n, x) => n + x.spend, 0), metaLeads = a.ads.reduce((n, x) => n + x.leads, 0);
  const cpl = metaLeads ? spend / metaLeads : null, target = Number(process.env.CPL_TARGET || 60);
  const sessions = t.days.slice(-7).reduce((n, d) => n + d.sessions, 0);
  const oldest = Math.min(...[a.at, l.at, t.at].filter(Boolean)), anyStale = a.stale || l.stale || t.stale;
  const off = <div className="d dn">Not connected, see Fix now</div>;
  const asOf = x => (x.stale && x.at ? <div className="d dn">As of {ago(x.at)}</div> : null);

  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/New_York' }));
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const date = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="phead"><div><div className="eyebrow">{date}</div><h1>{hello}{me ? `, ${me}` : ''}</h1></div><div className="acts"><Sample live={a.live && l.live && t.live} /><Refresh at={isFinite(oldest) ? oldest : null} stale={anyStale} /></div></div>

      <div className="stats">
        <a className="stat link" href="/leads"><div className="n">{noLeads ? '–' : wk}</div><div className="l">New leads, last 7 days</div>{noLeads ? off : <><Delta v={pct(wk, lw)} />{asOf(l)}<Spark data={leadSpark} /></>}</a>
        <a className="stat link" href="/sources"><div className="n">{noAds ? '–' : money(spend)}</div><div className="l">Ad spend, last 7 full days</div>{noAds ? off : <><div className="d flat">{metaLeads} lead{metaLeads === 1 ? '' : 's'} from ads</div>{asOf(a)}</>}</a>
        <a className="stat link" href="/sources"><div className="n">{noAds ? '–' : cpl ? money(cpl) : '–'}</div><div className="l">Cost per lead · target {money(target)}</div>{noAds ? off : cpl ? <div className={'d ' + (cpl <= target ? 'up' : 'dn')}>{cpl <= target ? 'Under target' : `${money(cpl - target)} over target`}</div> : spend ? <div className="d dn">No leads yet</div> : null}</a>
        <a className="stat link" href="/traffic"><div className="n">{noTraffic ? '–' : sessions.toLocaleString()}</div><div className="l">Site sessions, last 7 full days</div>{noTraffic ? off : <><Delta v={pct(sessions, t.prev?.sessions)} />{asOf(t)}<Spark data={t.days.slice(-7).map(d => d.sessions)} /></>}</a>
      </div>

      <div className="today">
        <YourDay me={me} today={today} tasks={tasks} nowProjects={nowProjects} projects={myProjects} callList={callList} waiting={waiting} />
        <div className="stack">
          <section className={'card' + (fix.length ? ' alert' : '')}>
            <div className="chead"><h2>Fix now</h2><span className="sub">{fix.length ? `${fix.length} item${fix.length > 1 ? 's' : ''} costing money or leads` : ''}</span></div>
            {fix.length ? fix.map((f, i) => <Flag key={i} f={f} />) : <div className="empty">Nothing urgent. Ads and leads are inside their targets.</div>}
            {watch.length > 0 && <details className="watch" style={{ marginTop: 6 }}>
              <summary className="sub" style={{ cursor: 'pointer', padding: '10px 0 4px', borderTop: '1px solid var(--line)' }}>Keep an eye on ({watch.length})</summary>
              {watch.map((f, i) => <Flag key={i} f={f} />)}
            </details>}
          </section>
          <section className="card feed">
            <div className="chead"><h2>Team activity</h2></div>
            {act.length ? act.map((x, i) => <div className="li" key={i}><div className={'uav' + (x.who === 'Jordana' ? ' j' : '')} style={{ width: 24, height: 24, fontSize: 11 }}>{(x.who || '?')[0]}</div><div style={{ minWidth: 0 }}><div style={{ fontSize: 13 }}><b style={{ fontWeight: 600 }}>{x.who}</b> {x.text}</div></div><div className="r faint">{ago(x.at)}</div></div>) : <div className="empty">Approvals, tasks and ideas show up here as you both work.</div>}
          </section>
        </div>
      </div>
    </div>
  );
}
