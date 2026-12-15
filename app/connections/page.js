import { connectionStatus, storageStatus } from '../../lib/connections';
import { getSyncInfo } from '../../lib/metaSync';
import { ago, PageHead } from '../../components/Bits';
import Refresh from '../../components/Refresh';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Connections · TPC Hub' };

const when = t => (t ? new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '');

export default async function Connections() {
  const [rows, kv, sync] = await Promise.all([connectionStatus(), storageStatus(), getSyncInfo()]);
  const all = [...rows.slice(0, 3), kv, ...rows.slice(3)];
  const broken = all.filter(r => r.ok === false && r.configured);
  return (
    <div className="stack" style={{ gap: 18 }}>
      <PageHead title="Connections" sub="Where the hub's numbers come from, whether each source is working, and what to do when one isn't. Refresh re-tests every source.">
        <Refresh />
      </PageHead>
      <section className={'card' + (broken.length ? ' alert' : '')}>
        <div className="chead"><h2>{broken.length ? `${broken.length} connection${broken.length > 1 ? 's' : ''} need attention` : 'Everything is connected'}</h2>
          {sync && <span className="sub">Ad cards last synced with Meta {sync.ok ? ago(sync.at) : sync.lastOk ? ago(sync.lastOk) : 'never'}</span>}</div>
        {all.map(r => {
          const lvl = r.ok === true ? 'ok' : r.ok === null ? '' : r.configured ? 'red' : 'amber';
          const state = r.ok === true ? 'Working' : r.ok === null ? 'Not checked yet' : r.configured ? 'Not working' : 'Not set up';
          return (
            <div className="crow" key={r.key}>
              <span className={'dot ' + lvl} style={{ marginTop: 7 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600 }}>{r.name}</div>
                <div className="sub">{r.feeds}</div>
                {r.error && <div style={{ marginTop: 6, fontSize: 13, color: r.configured ? 'var(--red)' : 'var(--warn)' }}>{r.error}</div>}
                {r.ok === false && r.fix && <div className="fixit"><b>How to fix:</b> {r.fix}</div>}
              </div>
              <div style={{ textAlign: 'right', fontSize: 12.5 }}>
                <span className={'badge ' + (lvl === 'ok' ? 'ok' : lvl === 'red' ? 'red' : lvl === 'amber' ? 'amber' : 'plain')}>{state}</span>
                {r.at && <div className="faint" style={{ marginTop: 6 }}>Checked {ago(r.at)}</div>}
                {r.ok === false && r.lastOk && <div className="faint">Last worked {when(r.lastOk)}</div>}
              </div>
            </div>);
        })}
      </section>
      <section className="card sub" style={{ fontSize: 13 }}>
        <b style={{ color: 'var(--fg)' }}>How fresh the numbers are.</b> Open pages refresh on their own every 5 minutes and whenever you come back to the tab. Leads are pulled from Follow Up Boss at most 5 minutes old, Meta ad numbers 10 minutes, Google Analytics 15 minutes, and ad cards re-sync with Meta every 10 minutes while the hub is open. A nightly job refreshes everything when nobody is looking. If a source fails, the hub keeps showing the last good numbers, marks them with their age, and lists the problem in Fix now.
      </section>
    </div>
  );
}
