'use client';
import { useState } from 'react';
import { ago } from '../components/Bits';

const fmt = (d, today) => {
  if (!d) return '';
  if (d < today) { const n = Math.round((new Date(today) - new Date(d)) / 864e5); return n === 1 ? 'Yesterday' : `${n} days late`; }
  if (d === today) return 'Today';
  const x = new Date(d + 'T12:00:00'), n = Math.round((x - new Date(today + 'T12:00:00')) / 864e5);
  return n === 1 ? 'Tomorrow' : n < 7 ? x.toLocaleDateString('en-US', { weekday: 'short' }) : x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export default function YourDay({ me, today, tasks: initial, nowProjects, projects, callList, waiting }) {
  const [tasks, setTasks] = useState(initial), [done, setDone] = useState({}), [more, setMore] = useState(false), [msg, setMsg] = useState('');
  const board = me === 'Dezirae' ? 'Dez' : me;
  async function toggle(t) {
    const d = !done[t.id]; setDone({ ...done, [t.id]: d });
    const { id, path, project, ...data } = t;
    await fetch('/api/homebase', { method: 'POST', body: JSON.stringify({ op: 'set', path, id, data: { ...data, done: d, updated: Date.now() } }) });
  }
  async function add(e) {
    e.preventDefault();
    const f = new FormData(e.target), title = String(f.get('t') || '').trim(), pid = f.get('p'), due = f.get('d') || '';
    if (!title) return;
    if (!pid) { setMsg('Pick a project for the task.'); return; }
    const p = projects.find(x => x.id === pid), path = p.path.replace(/projects$/, 'tasks'), id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    const data = { projectId: pid, title, owner: board, due, done: false, created: Date.now(), updated: Date.now() };
    const r = await fetch('/api/homebase', { method: 'POST', body: JSON.stringify({ op: 'set', path, id, data }) });
    if (r.ok) { setTasks(ts => [...ts, { id, path, project: p.title, ...data }].sort((x, y) => (x.due || '9999').localeCompare(y.due || '9999'))); e.target.reset(); setMsg(''); }
    else setMsg('That task didn’t save. Try again.');
  }
  const soon = tasks.filter(t => !t.due || t.due <= addDays(today, 7)), later = tasks.filter(t => t.due && t.due > addDays(today, 7));
  const shown = more ? tasks : soon.slice(0, 8);
  const lateN = tasks.filter(t => t.due && t.due < today && !done[t.id]).length;
  return (
    <section className="card">
      <div className="chead"><h2>Your day</h2><span className="sub">{tasks.length ? `${tasks.length} open task${tasks.length > 1 ? 's' : ''}${lateN ? `, ${lateN} late` : ''}` : ''}</span></div>

      {waiting.map((w, i) => <div className="wait" key={i}><span className="n">{w.n}</span><span className="t">{w.t}</span><a className="btn dark mini" href={w.href}>{w.b}</a></div>)}

      {callList.length > 0 && <div style={{ marginBottom: 6 }}>
        <div className="lbl" style={{ marginTop: 6 }}>Leads waiting for a first call</div>
        {callList.map(l => <div className="task" key={l.id}><span className="dot red" style={{ marginTop: 6 }} /><div style={{ minWidth: 0 }}><div className="t">{l.name}</div><div className="m">{l.source} · in {ago(l.created)}{l.unassigned ? ' · unassigned' : ''}</div></div>
          <div className="r row" style={{ gap: 6, flexWrap: 'nowrap' }}>{l.phone && <a className="btn sec mini" href={`tel:${l.phone}`}>Call</a>}<a className="btn sec mini" href={`https://app.followupboss.com/2/people/view/${l.id}`} target="_blank" rel="noopener">Open in FUB</a></div></div>)}
      </div>}

      <div className="lbl" style={{ marginTop: 10 }}>Tasks</div>
      {shown.length ? shown.map(t => (
        <div className={'task' + (done[t.id] ? ' done' : '')} key={t.id}>
          <button className="cb" aria-label={done[t.id] ? 'Mark not done' : 'Mark done'} onClick={() => toggle(t)}>{done[t.id] ? <span style={{ color: '#fff', fontSize: 12, lineHeight: 1 }}>✓</span> : null}</button>
          <div style={{ minWidth: 0 }}><div className="t">{t.title}</div><a className="m" style={{ color: 'var(--muted)', textDecoration: 'none' }} href={`/tasks?open=${t.projectId}`}>{t.project}</a></div>
          <div className={'r' + (t.due && t.due < today && !done[t.id] ? ' late' : '')}>{fmt(t.due, today)}</div>
        </div>)) : <div className="empty" style={{ textAlign: 'left', padding: '8px 0' }}>No open tasks with your name on them. Add one below or in Home Base.</div>}
      {!more && (later.length > 0 || soon.length > 8) && <button className="ghost mini" style={{ marginTop: 4 }} onClick={() => setMore(true)}>Show all {tasks.length}</button>}

      <form className="qa" onSubmit={add}>
        <input name="t" placeholder="Add a task for yourself" />
        <select name="p" defaultValue=""><option value="">Project…</option>{projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
        <input name="d" type="date" />
        <button>Add</button>
        {msg && <div className="sub" style={{ width: '100%', color: 'var(--red)' }}>{msg}</div>}
      </form>

      {nowProjects.length > 0 && <div style={{ marginTop: 16 }}>
        <div className="lbl">Your Now projects</div>
        <div className="row" style={{ gap: 6 }}>{nowProjects.map(p => <a key={p.id} href={`/tasks?open=${p.id}`} className="badge accent plain" style={{ textDecoration: 'none', padding: '4px 10px' }}>{p.title}{p.target ? ` · ${fmt(p.target, today)}` : ''}</a>)}</div>
      </div>}
    </section>
  );
}
function addDays(s, n) { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
