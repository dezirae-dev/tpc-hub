'use client';
import { useMemo, useState } from 'react';
import { ago, Sample } from '../../components/Bits';
import Refresh from '../../components/Refresh';
// Same rule as the server: FUB's contacted flag when present, otherwise no activity logged yet.
const notContacted = l => (l.contacted == null ? !l.lastActivity : !l.contacted);

const FILTERS = [['', 'All'], ['uncontacted', 'Not contacted'], ['unassigned', 'Unassigned'], ['mine', 'Mine']];
const fub = id => `https://app.followupboss.com/2/people/view/${id}`;

export default function LeadsView({ leads, live, at, stale, error, me, initialFilter }) {
  const [days, setDays] = useState(30), [filter, setFilter] = useState(initialFilter), [src, setSrc] = useState(''), [q, setQ] = useState('');
  const now = Date.now();
  const mine = l => !!me && String(l.assignedTo || '').toLowerCase().startsWith(me.toLowerCase());
  const inRange = useMemo(() => leads.filter(l => now - new Date(l.created) < days * 864e5), [leads, days]);
  const rows = inRange.filter(l =>
    (filter !== 'uncontacted' || notContacted(l)) && (filter !== 'unassigned' || !l.assignedTo) && (filter !== 'mine' || mine(l)) &&
    (!src || l.source === src) && (!q || [l.name, l.email, l.phone, (l.tags || []).join(' ')].join(' ').toLowerCase().includes(q.toLowerCase())));
  const sources = [...new Set(inRange.map(l => l.source))].sort();
  const n = { uncontacted: inRange.filter(notContacted).length, unassigned: inRange.filter(l => !l.assignedTo).length, mine: inRange.filter(mine).length, '': inRange.length };
  function csv() {
    const head = ['Name', 'Email', 'Phone', 'Source', 'Stage', 'Assigned', 'Created', 'Last touch', 'Tags'];
    const body = rows.map(l => [l.name, l.email, l.phone, l.source, l.stage, l.assignedTo, l.created, l.lastActivity || '', (l.tags || []).join('; ')].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([[head.join(','), ...body].join('\n')], { type: 'text/csv' })); a.download = `tpc-leads-${days}d.csv`; a.click();
  }
  return (
    <div>
      <div className="phead"><div><h1>Leads</h1><div className="sub">TPC leads from Follow Up Boss. Red rows haven’t been contacted an hour after they came in.</div></div>
        <div className="acts"><Sample live={live} /><Refresh at={at} stale={stale} /><button className="sec" onClick={csv}>Export CSV</button><a className="btn sec" href="https://app.followupboss.com/2/people" target="_blank" rel="noopener">Open Follow Up Boss</a></div></div>
      {error && <div className="card alert" style={{ marginBottom: 14, fontSize: 13 }}><b>Follow Up Boss isn’t answering.</b> {at ? `Showing the last good list from ${ago(at)}. ` : ''}{error} <a href="/connections">How to fix</a></div>}
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14, gap: 12 }}>
        <div className="row" style={{ gap: 10 }}>
          <div className="seg">{FILTERS.map(([k, t]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{t}<span className="n">{n[k]}</span></button>)}</div>
          <select value={src} onChange={e => setSrc(e.target.value)} style={{ width: 'auto', minWidth: 170 }}><option value="">All sources</option>{sources.map(s => <option key={s}>{s}</option>)}</select>
        </div>
        <div className="row" style={{ gap: 10 }}>
          <div className="search" style={{ width: 240 }}><input placeholder="Search name, email, phone, tag" value={q} onChange={e => setQ(e.target.value)} /></div>
          <div className="seg">{[7, 30, 90].map(d => <button key={d} className={days === d ? 'on' : ''} onClick={() => setDays(d)}>{d}d</button>)}</div>
        </div>
      </div>
      <div className="card flush scroll"><table><thead><tr><th>Name</th><th>Source</th><th>Stage</th><th>Assigned</th><th>Came in</th><th>Last touch</th><th></th></tr></thead><tbody>
        {rows.map(l => {
          const hrs = (now - new Date(l.created)) / 36e5, nc = notContacted(l), bad = nc && hrs > 1;
          return <tr key={l.id}>
            <td><div className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><span className={'dot ' + (bad ? 'red' : !l.assignedTo ? 'amber' : !nc ? 'ok' : '')} style={{ marginTop: 0 }} /><div><a href={fub(l.id)} target="_blank" rel="noopener" style={{ color: 'var(--fg)', fontWeight: 500, textDecoration: 'none' }}>{l.name}</a>{(l.tags || []).filter(t => t !== 'TPC Lead').length > 0 && <div className="faint" style={{ fontSize: 12 }}>{l.tags.filter(t => t !== 'TPC Lead').join(', ')}</div>}</div></div></td>
            <td>{l.source}</td><td>{l.stage || '–'}</td>
            <td>{l.assignedTo || <span className="badge amber">Unassigned</span>}</td>
            <td className="sub">{ago(l.created)}</td>
            <td>{nc ? <span className={'badge ' + (bad ? 'red' : 'plain')}>Not contacted</span> : <span className="sub">{l.lastActivity ? ago(l.lastActivity) : 'Contacted'}</span>}</td>
            <td className="num"><div className="row" style={{ gap: 4, justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
              {l.phone && <a className="btn ghost mini" href={`tel:${l.phone}`}>Call</a>}
              {l.phone && <a className="btn ghost mini" href={`sms:${l.phone}`}>Text</a>}
              {l.email && <a className="btn ghost mini" href={`mailto:${l.email}`}>Email</a>}
              <a className="btn sec mini" href={fub(l.id)} target="_blank" rel="noopener">FUB</a></div></td>
          </tr>;
        })}
      </tbody></table>{!rows.length && <div className="empty">No leads match these filters.</div>}</div>
    </div>
  );
}
