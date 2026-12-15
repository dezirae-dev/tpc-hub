'use client';
import { useEffect, useMemo, useState } from 'react';
import { money, ago } from '../../components/Bits';

const KEYS = ['primary', 'headline', 'description'], GL = { primary: 'Primary text', headline: 'Headlines', description: 'Descriptions' };
const uniq = a => [...new Set((a || []).map(x => (x == null ? '' : String(x)).trim()).filter(Boolean))];
function groups(p) {
  const t = p.texts;
  if (t && (t.primary || t.headline || t.description)) return { primary: uniq(t.primary), headline: uniq(t.headline), description: uniq(t.description) };
  const c = p.copy || [];
  return { primary: uniq(c.map(x => x.primary)), headline: uniq(c.map(x => x.headline)), description: uniq(c.map(x => x.description)) };
}
const TABS = [
  ['pending', 'Needs review', ['pending']],
  ['changes', 'Changes requested', ['changes']],
  ['approved', 'Approved', ['approved']],
  ['live', 'Live', ['live']],
  ['past', 'Past', ['paused', 'rejected']],
];
const LABEL = { pending: ['Needs review', 'amber'], changes: ['Changes requested', 'amber'], approved: ['Approved', 'ok'], live: ['Live', 'ok'], paused: ['Ended', ''], rejected: ['Rejected', 'red'] };
const day = s => (s ? new Date(String(s).length <= 10 ? s + 'T12:00:00' : s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');
// Meta's delivery status in plain words (only when it adds something to the badge).
const metaNote = s => !s || s === 'ACTIVE' ? '' : s === 'NOT_FOUND' ? 'Not in the ad account any more' : 'Meta: ' + String(s).toLowerCase().replace(/_/g, ' ');
const act = 'https://adsmanager.facebook.com/adsmanager/manage/ads?selected_ad_ids=';

export default function Approvals({ initialTab }) {
  const [pk, setPk] = useState([]), [edits, setEdits] = useState({}), [tab, setTab] = useState(initialTab || 'pending'), [sel, setSel] = useState(null), [who, setWho] = useState(''), [msg, setMsg] = useState(''), [loaded, setLoaded] = useState(false), [q, setQ] = useState(''), [sync, setSync] = useState(null), [syncing, setSyncing] = useState(false);
  const load = (force) => fetch('/api/approvals' + (force ? '?sync=1' : '')).then(r => r.json()).then(d => { setPk(d.packages); setEdits(d.edits); setSync(d.sync || null); setLoaded(true); return d.packages; });
  const resync = async () => { setSyncing(true); try { await load(true); } finally { setSyncing(false); } };
  useEffect(() => { const r = () => load(); window.addEventListener('hub:refresh', r); return () => window.removeEventListener('hub:refresh', r); }, []);
  useEffect(() => { load(); fetch('/api/whoami').then(r => r.json()).then(j => setWho(j.name || '')); }, []);
  const count = k => pk.filter(p => TABS.find(t => t[0] === k)[2].includes(p.status)).length;
  const rows = useMemo(() => pk.filter(p => TABS.find(t => t[0] === tab)[2].includes(p.status) && (!q || (p.title + ' ' + (p.summary || '')).toLowerCase().includes(q.toLowerCase())))
    .sort((a, b) => String(b.updated || b.created || '').localeCompare(String(a.updated || a.created || ''))), [pk, tab, q]);
  const cur = rows.find(p => p.id === sel) || rows[0];
  const say = m => { setMsg(m); setTimeout(() => setMsg(''), 3500); };
  useEffect(() => {
    const k = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !rows.length) return;
      const i = rows.findIndex(p => p.id === cur?.id);
      if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); setSel(rows[Math.min(rows.length - 1, i + 1)].id); }
      if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); setSel(rows[Math.max(0, i - 1)].id); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [rows, cur]);
  async function after(id) {
    const i = rows.findIndex(p => p.id === id), next = rows[i + 1] || rows[i - 1];
    await load(); setSel(next ? next.id : null);
  }
  return (
    <div>
      <div className="phead"><div><h1>Ad approvals</h1><div className="sub">{who === 'Jordana' ? 'Tick the copy you want, edit anything inline, then approve.' : 'Packages go to Jordana for review. Changes she asks for land in Changes requested.'}</div></div>
        <div className="acts">{sync && <span className={sync.ok ? 'faint' : 'dn'} style={{ fontSize: 12 }} title={sync.error || ''}>{sync.ok ? `Meta synced ${ago(sync.at)}` : 'Meta sync failed'}</span>}<button className="btn sec mini" onClick={resync} disabled={syncing}>{syncing ? 'Syncing…' : 'Sync now'}</button><div className="search" style={{ width: 240 }}><input placeholder="Search ads" value={q} onChange={e => setQ(e.target.value)} /></div></div></div>
      {sync && !sync.ok && <div className="card" style={{ borderColor: 'var(--red)', marginBottom: 12, fontSize: 13 }}><b>Live and Past results are out of date.</b> {sync.error}{sync.lastOk ? ` Last good sync ${ago(sync.lastOk)}.` : ''}</div>}
      <div className="tabs">{TABS.map(([k, t]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setSel(null); }}>{t}{count(k) ? <span className="faint" style={{ marginLeft: 6 }}>{count(k)}</span> : null}</button>)}</div>
      {msg && <div className="toast">{msg}</div>}
      {!loaded ? <div className="empty">Loading…</div> : !rows.length ? <div className="card empty">{tab === 'pending' ? 'You’re all caught up. New ad packages appear here when Dezirae sends them.' : 'Nothing here.'}</div> : (
        <div className="inbox">
          <div className="ilist">{rows.map(p => {
            const [l, c] = LABEL[p.status] || ['', ''];
            return <button key={p.id} className={'ii' + (cur?.id === p.id ? ' on' : '')} onClick={() => setSel(p.id)}>
              <div className="t">{p.title}{(p.rev || 1) > 1 && <span className="badge plain" style={{ fontSize: 10.5 }}>v{p.rev}</span>}</div>
              <div className="m">{[p.campaign && p.adset ? `${p.campaign} › ${p.adset}` : (p.audience || '').split(/[,(]/)[0].slice(0, 48), day(p.updated || p.created)].filter(Boolean).join(' · ')}</div>
              {tab !== 'pending' && <div style={{ marginTop: 6 }}><span className={'badge ' + c}>{l}</span>{p.stats && <span className="faint" style={{ fontSize: 12, marginLeft: 8 }}>{money(p.stats.spend)} · {p.stats.leads} leads, all time</span>}{metaNote(p.metaStatus) && <div className={/DISAPPROVED|ISSUES/.test(p.metaStatus) ? 'dn' : 'faint'} style={{ fontSize: 12, marginTop: 4 }}>{metaNote(p.metaStatus)}</div>}</div>}
            </button>;
          })}</div>
          <div className="detail">{cur && <Detail key={cur.id + (cur.rev || 1)} p={cur} edits={edits[cur.id]?.rev === (cur.rev || 1) ? edits[cur.id].items : []} who={who} reload={load} after={after} say={say} />}</div>
        </div>)}
    </div>
  );
}

function Detail({ p, edits, who, reload, after, say }) {
  const g = groups(p), review = p.status === 'pending';
  const [sel, setSel] = useState(() => Object.fromEntries(KEYS.map(k => [k, new Set(g[k].map((_, i) => i))]))), [editing, setEditing] = useState(null), [draft, setDraft] = useState(''), [note, setNote] = useState(''), [busy, setBusy] = useState(false), [confirm, setConfirm] = useState(false);
  const shown = (k, x) => edits.find(e => e.g === k && e.orig === x)?.text || x;
  const aud = p.audience || (p.campaign ? `${p.campaign} › ${p.adset}` : ''), lp = p.destination?.url || '';
  const [l, c] = LABEL[p.status] || ['', ''];
  async function saveEdit(k, x) {
    const t = draft.trim(); if (!t) return;
    const items = edits.filter(e => !(e.g === k && e.orig === x)); if (t !== x) items.push({ g: k, orig: x, text: t, by: who });
    await fetch('/api/approvals', { method: 'POST', body: JSON.stringify({ action: 'edit', id: p.id, rev: p.rev || 1, items }) }); setEditing(null); reload(); say('Edit saved');
  }
  async function decide(decision) {
    if (decision === 'changes' && !note.trim()) return say('Add a note so the changes are clear.');
    if (decision === 'rejected' && !confirm) { setConfirm(true); return say('Press Reject again to confirm.'); }
    const picks = {}, notPicked = {};
    KEYS.forEach(k => { picks[k] = g[k].filter((_, i) => sel[k].has(i)).map(x => shown(k, x)); notPicked[k] = g[k].filter((_, i) => !sel[k].has(i)).map(x => shown(k, x)); });
    if (decision === 'approved' && KEYS.some(k => g[k].length && !picks[k].length)) return say('Keep at least one option ticked in each group.');
    setBusy(true);
    const r = await fetch('/api/approvals', { method: 'POST', body: JSON.stringify({ action: 'decide', id: p.id, decision, note, picks, notPicked, edits: edits.map(e => ({ g: e.g, orig: e.orig, text: e.text })), by: who }) });
    setBusy(false);
    if (!r.ok) return say('That didn’t save. Try again.');
    say({ approved: 'Approved. Dezirae has been notified.', changes: 'Changes requested. Dezirae has been notified.', rejected: 'Rejected.' }[decision]);
    after(p.id);
  }
  const stats = p.stats;
  return (
    <div className="stack">
      <section className="card stack">
        <div className="chead" style={{ marginBottom: 0 }}><div><h2 style={{ fontSize: 26 }}>{p.title}</h2>{p.summary && <div className="sub" style={{ marginTop: 4 }}>{p.summary}</div>}</div><span className={'badge ' + c}>{l}</span></div>
        <div className="kv">
          {aud && <div><b>Audience</b>{aud}</div>}
          {lp && <div><b>Landing page</b><a href={lp} target="_blank" rel="noopener">{lp.replace(/^https?:\/\/(www\.)?/, '').split('?')[0]}</a></div>}
          {p.form?.name && <div><b>Lead form</b>{p.form.name}</div>}
          {p.budget && <div><b>Budget</b>{String(p.budget)}</div>}
          {stats && <div><b>Results, all time{stats.asOf ? ` (as of ${day(stats.asOf)})` : ''}</b>{money(stats.spend)} spent · {stats.leads} lead{stats.leads === 1 ? '' : 's'}{stats.leads ? ` · ${money(stats.spend / stats.leads)} each` : ''}</div>}
          {p.adId && <div><b>Meta</b><a href={act + p.adId} target="_blank" rel="noopener">Open in Ads Manager</a></div>}
        </div>
        {p.status === 'changes' && p.decision?.note && <div className="wait" style={{ background: 'var(--warn-soft)', margin: 0 }}><div><div className="t">Jordana’s note</div><div className="sub" style={{ color: 'var(--fg)' }}>{p.decision.note}</div></div></div>}
        {p.stateNote && <div className="sub">{p.stateNote}</div>}
      </section>

      {(p.creatives || []).length > 0 && <section className="card"><div className="chead"><h3>Creatives</h3><span className="sub">{p.creatives.length}</span></div>
        <div className="gal">{p.creatives.map((cr, i) => cr.type === 'video' ? <video key={i} controls preload="metadata" src={cr.url} /> : cr.type === 'link' ? <a key={i} href={cr.url} target="_blank" rel="noopener">{cr.label}</a> : <img key={i} alt={cr.label || ''} src={cr.url} />)}</div></section>}

      {KEYS.some(k => g[k].length) && <section className="card stack">
        <div className="chead" style={{ marginBottom: 0 }}><h3>Ad copy</h3>{review && <span className="sub">Untick what you don’t want · double-click to edit</span>}</div>
        {KEYS.filter(k => g[k].length).map(k => (
          <div key={k}><div className="lbl">{GL[k]} <span className="faint">({g[k].length})</span></div><div className="stack" style={{ gap: 8 }}>{g[k].map((x, i) => {
            const key = k + i, ed = edits.find(e => e.g === k && e.orig === x), on = sel[k].has(i);
            if (editing === key) return <div className="opt" key={key} style={{ display: 'block', cursor: 'default' }}><textarea rows={Math.min(10, Math.max(3, draft.split('\n').length + 1))} value={draft} onChange={e => setDraft(e.target.value)} autoFocus /><div className="row" style={{ marginTop: 8 }}><button className="mini" onClick={() => saveEdit(k, x)}>Save edit</button><button className="ghost mini" onClick={() => setEditing(null)}>Cancel</button></div></div>;
            return <label className={'opt' + (review && !on ? ' off' : '')} key={key} onDoubleClick={() => { if (review) { setEditing(key); setDraft(ed?.text || x); } }}>
              {review && <input type="checkbox" checked={on} onChange={e => { const s = new Set(sel[k]); e.target.checked ? s.add(i) : s.delete(i); setSel({ ...sel, [k]: s }); }} />}
              <div className="pre" style={{ flex: 1 }}>{ed?.text || x}{ed && <div style={{ marginTop: 6 }}><span className="badge accent">Edited by {ed.by || 'someone'}</span></div>}</div>
              {review && <button className="ghost mini" onClick={e => { e.preventDefault(); setEditing(key); setDraft(ed?.text || x); }}>Edit</button>}
            </label>;
          })}</div></div>))}
      </section>}

      {review && <div className="dbar">
        <textarea rows={1} value={note} onChange={e => setNote(e.target.value)} placeholder="Note for Dezirae (needed if you request changes)" />
        <button className="bad" disabled={busy} onClick={() => decide('rejected')}>{confirm ? 'Confirm reject' : 'Reject'}</button>
        <button className="sec" disabled={busy} onClick={() => decide('changes')}>Request changes</button>
        <button className="dark" disabled={busy} onClick={() => decide('approved')}>Approve</button>
      </div>}
    </div>
  );
}
