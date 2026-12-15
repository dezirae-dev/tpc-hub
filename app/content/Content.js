'use client';
import { useEffect, useMemo, useState } from 'react';
const TABS = [['pending', 'Needs review', ['pending']], ['changes', 'Changes requested', ['changes']], ['approved', 'Approved & scheduled', ['approved', 'scheduled']], ['published', 'Published', ['published']], ['rejected', 'Rejected', ['rejected']]];
const LBL = { pending: ['Needs review', 'amber'], changes: ['Changes requested', 'amber'], approved: ['Approved, scheduling soon', 'accent'], scheduled: ['Scheduled', 'ok'], published: ['Published', 'ok'], rejected: ['Rejected', 'red'] };
const TYPE = { reel: 'Reel', image: 'Single image', carousel: 'Carousel' };
const when = s => s ? new Date(s).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' }) : '';
const toLocalInput = s => { try { const d = new Date(s); const p = new Date(d.toLocaleString('en-US', { timeZone: 'America/New_York' })); const z = n => String(n).padStart(2, '0'); return `${p.getFullYear()}-${z(p.getMonth() + 1)}-${z(p.getDate())}T${z(p.getHours())}:${z(p.getMinutes())}`; } catch { return ''; } };

export default function Content() {
  const [posts, setPosts] = useState([]), [tab, setTab] = useState('pending'), [sel, setSel] = useState(null), [msg, setMsg] = useState(''), [loaded, setLoaded] = useState(false), [who, setWho] = useState('');
  const load = () => fetch('/api/content').then(r => r.json()).then(d => { setPosts(d.posts || []); setLoaded(true); });
  useEffect(() => { const r = () => load(); window.addEventListener('hub:refresh', r); return () => window.removeEventListener('hub:refresh', r); }, []);
  useEffect(() => { load(); fetch('/api/whoami').then(r => r.json()).then(j => setWho(j.name || '')); }, []);
  const inTab = (p, k) => TABS.find(t => t[0] === k)[2].includes(p.status);
  const rows = useMemo(() => posts.filter(p => inTab(p, tab)).sort((a, b) => new Date(a.slot || 0) - new Date(b.slot || 0)), [posts, tab]);
  const cur = rows.find(p => p.id === sel) || rows[0];
  const say = m => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  async function after(id) { const i = rows.findIndex(p => p.id === id), next = rows[i + 1] || rows[i - 1]; await load(); setSel(next ? next.id : null); }
  return (
    <div>
      <div className="phead"><div><h1>Content</h1><div className="sub">Instagram posts drafted from the weekly plan. Approve, tweak the caption or time, or send back with a note. Approved posts schedule automatically.</div></div></div>
      <div className="tabs">{TABS.map(([k, t]) => { const n = posts.filter(p => inTab(p, k)).length; return <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setSel(null); }}>{t}{n ? <span className="faint" style={{ marginLeft: 6 }}>{n}</span> : null}</button>; })}</div>
      {msg && <div className="toast">{msg}</div>}
      {!loaded ? <div className="empty">Loading…</div> : !rows.length ? <div className="card empty">{tab === 'pending' ? 'No drafts waiting. New posts land here after the weekly content plan runs.' : 'Nothing here.'}</div> : (
        <div className="inbox">
          <div className="ilist">{rows.map(p => <button key={p.id} className={'ii' + (cur?.id === p.id ? ' on' : '')} onClick={() => setSel(p.id)}>
            <div className="t">{p.title}</div>
            <div className="m">{[TYPE[p.type] || 'Carousel', when(p.slot)].filter(Boolean).join(' · ')}</div>
            {(p.development || p.city) && <div className="m">{[p.development, p.city].filter(Boolean).join(', ')}</div>}
          </button>)}</div>
          <div className="detail">{cur && <Post key={cur.id + (cur.rev || 1)} p={cur} who={who} after={after} say={say} />}</div>
        </div>)}
    </div>
  );
}

function Post({ p, who, after, say }) {
  const review = p.status === 'pending';
  const [cap, setCap] = useState(p.caption || ''), [slot, setSlot] = useState(toLocalInput(p.slot)), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false);
  const [l, c] = LBL[p.status] || ['', ''];
  async function decide(decision) {
    if (decision === 'changes' && !note.trim()) return say('Add a note so the changes are clear.');
    if (decision === 'rejected' && !confirm) { setConfirm(true); return say('Press Reject again to confirm.'); }
    setBusy(true);
    const body = { action: 'decide', id: p.id, decision, note, caption: cap };
    if (slot && slot !== toLocalInput(p.slot)) body.slot = new Date(slot).toISOString();
    const r = await fetch('/api/content', { method: 'POST', body: JSON.stringify(body) });
    setBusy(false);
    if (!r.ok) return say('That didn’t save. Try again.');
    say({ approved: 'Approved. It will be scheduled automatically.', changes: 'Sent back with your note.', rejected: 'Rejected.' }[decision]);
    after(p.id);
  }
  return (
    <div className="stack">
      <section className="card stack">
        <div className="chead" style={{ marginBottom: 0 }}><div><h2 style={{ fontSize: 26 }}>{p.title}</h2><div className="sub" style={{ marginTop: 4 }}>{[TYPE[p.type] || 'Carousel', p.pillar, p.development, p.city].filter(Boolean).join(' · ')}</div></div><span className={'badge ' + c}>{l}</span></div>
        <div className="kv">
          <div><b>Publishes</b>{review ? <input type="datetime-local" value={slot} onChange={e => setSlot(e.target.value)} style={{ maxWidth: 240 }} /> : (when(p.slot) || '–') + ' ET'}</div>
          {p.networks?.length > 0 && <div><b>Posts to</b>{p.networks.join(', ')}</div>}
          {p.keywords?.length > 0 && <div><b>Comment keyword</b>{p.keywords.join(', ')}</div>}
          {p.repurposedFrom && <div><b>Repurposed from</b>{p.repurposedFrom}</div>}
        </div>
        {p.why && <div><div className="lbl">Why this post</div><div className="sub" style={{ color: 'var(--fg)' }}>{p.why}</div></div>}
        {p.decision?.note && !review && <div className="wait" style={{ background: 'var(--warn-soft)', margin: 0 }}><div><div className="t">Note from {p.decision.by || 'review'}</div><div className="sub" style={{ color: 'var(--fg)' }}>{p.decision.note}</div></div></div>}
      </section>
      <section className="card"><div className="chead"><h3>Media</h3><span className="sub">{(p.media || []).length || ''}</span></div>
        <div className="gal">{(p.media || []).map((m, i) => m.type === 'video' ? <video key={i} controls preload="metadata" src={m.url} /> : <img key={i} alt={m.label || ''} src={m.url} />)}{!(p.media || []).length && <div className="sub">No media attached.</div>}</div></section>
      <section className="card"><div className="chead"><h3>Caption</h3>{p.edited && <span className="badge accent">Edited</span>}</div>
        {review ? <textarea rows={Math.min(22, Math.max(8, cap.split('\n').length + 2))} value={cap} onChange={e => setCap(e.target.value)} /> : <div className="pre">{p.caption}</div>}</section>
      {review && <div className="dbar">
        <textarea rows={1} value={note} onChange={e => setNote(e.target.value)} placeholder="Note (needed if you request changes)" />
        <button className="bad" disabled={busy} onClick={() => decide('rejected')}>{confirm ? 'Confirm reject' : 'Reject'}</button>
        <button className="sec" disabled={busy} onClick={() => decide('changes')}>Request changes</button>
        <button className="dark" disabled={busy} onClick={() => decide('approved')}>Approve</button>
      </div>}
    </div>);
}
