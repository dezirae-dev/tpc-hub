'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

const NAV = [
  { items: [['/', 'Today'], ['/tasks', 'Home Base', 'homebase']] },
  { label: 'Marketing', items: [['/approvals', 'Ad approvals', 'approvals'], ['/content', 'Content', 'content'], ['/brainstorm', 'Brainstorm']] },
  { label: 'Leads & reports', items: [['/leads', 'Leads', 'leads'], ['/sources', 'Sources & costs'], ['/traffic', 'Traffic']] },
];
const EVERY = 5 * 60 * 1000; // auto-refresh while the tab is open
const ON_RETURN = 60 * 1000; // and when you come back to a tab left alone this long
const PAGES = [...NAV.flatMap(g => g.items.map(([href, label]) => ({ href, label }))), { href: '/connections', label: 'Connections' }];

export default function Shell({ user, counts = {}, children }) {
  const path = usePathname(), router = useRouter(), [open, setOpen] = useState(false), [cmd, setCmd] = useState(false), [pick, setPick] = useState(!user);
  useEffect(() => { setOpen(false); }, [path]);
  // Keep every page current without a manual reload: server pages re-render, client pages (approvals, content) reload their data.
  const last = useRef(Date.now());
  useEffect(() => { last.current = Date.now(); }, [path]);
  useEffect(() => {
    const pull = () => { if (document.visibilityState !== 'visible') return; last.current = Date.now(); router.refresh(); window.dispatchEvent(new Event('hub:refresh')); };
    const t = setInterval(() => { if (Date.now() - last.current >= EVERY - 1000) pull(); }, 30000);
    const back = () => { if (document.visibilityState === 'visible' && Date.now() - last.current > ON_RETURN) pull(); };
    document.addEventListener('visibilitychange', back); window.addEventListener('focus', back);
    const mark = () => { last.current = Date.now(); }; window.addEventListener('hub:refresh', mark);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', back); window.removeEventListener('focus', back); window.removeEventListener('hub:refresh', mark); };
  }, [router]);
  useEffect(() => {
    const k = e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setCmd(c => !c); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  const on = href => (href === '/' ? path === '/' : path.startsWith(href));
  const hot = key => key === 'leads' || key === 'homebase' || (key === 'approvals' && counts.approvalsHot) || (key === 'content' && user === 'Jordana');
  return (
    <div className={'shell' + (open ? ' open' : '')}>
      <div className="mtop"><button aria-label="Open menu" onClick={() => setOpen(true)}>☰</button><img src="/brand/P-cream.png" alt="" /><span>TPC Hub</span><div className="sp" /><button aria-label="Search" onClick={() => setCmd(true)}>⌕</button></div>
      <aside className="side" onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
        <Link href="/" className="brand"><img src="/brand/P-cream.png" alt="" /><span>The Premier<br />Connection</span></Link>
        <button className="findbtn" onClick={() => setCmd(true)}>Search or add<kbd>⌘K</kbd></button>
        {NAV.map((g, i) => <div key={i}>
          {g.label && <div className="navgrp">{g.label}</div>}
          {g.items.map(([href, label, key]) => <Link key={href} href={href} className={'navl' + (on(href) ? ' on' : '')}>{label}{key && counts[key] > 0 && <span className={'cnt' + (hot(key) ? ' hot' : '')}>{counts[key]}</span>}</Link>)}
        </div>)}
        <Link href="/connections" className={'conn' + (counts.broken ? ' bad' : '')}><i />{counts.broken ? `${counts.broken} connection${counts.broken > 1 ? 's' : ''} down` : 'All connections working'}</Link>
        <div className="sidefoot">
          <div className={'uav' + (user === 'Jordana' ? ' j' : '')}>{(user || '?')[0]}</div>
          <div style={{ minWidth: 0 }}><div className="nm">{user || 'Who is this?'}</div>
            <div className="row" style={{ gap: 10 }}><button className="lk" onClick={() => setPick(true)}>Switch</button>
              <form action="/api/logout" method="post"><button className="lk">Sign out</button></form></div></div>
        </div>
      </aside>
      <main className="main">{children}</main>
      {cmd && <Command user={user} close={() => setCmd(false)} />}
      {pick && <WhoPicker user={user} close={() => setPick(false)} />}
    </div>
  );
}

function WhoPicker({ user, close }) {
  async function choose(name) { await fetch('/api/whoami', { method: 'POST', body: JSON.stringify({ name }) }); location.reload(); }
  return (
    <div className="cmdk" onClick={e => { if (e.target === e.currentTarget && user) close(); }}>
      <div className="box" style={{ padding: 24, width: 'min(380px, calc(100% - 24px))' }}>
        <h2>Who's signed in?</h2><div className="sub" style={{ margin: '6px 0 16px' }}>Your day, tasks and approvals follow this name.</div>
        <div className="stack" style={{ gap: 8 }}>{['Dezirae', 'Jordana'].map(n => <button key={n} className={n === user ? '' : 'sec'} onClick={() => choose(n)}>{n}</button>)}</div>
      </div>
    </div>
  );
}

function Command({ user, close }) {
  const router = useRouter(), [q, setQ] = useState(''), [i, setI] = useState(0), [hb, setHb] = useState(null), [busy, setBusy] = useState(''), inp = useRef();
  useEffect(() => { inp.current?.focus(); fetch('/api/homebase').then(r => r.json()).then(j => setHb(j.store)).catch(() => {}); }, []);
  const items = useMemo(() => {
    const s = q.trim().toLowerCase(), out = [];
    const pages = PAGES.filter(p => !s || p.label.toLowerCase().includes(s));
    pages.forEach(p => out.push({ group: 'Go to', label: p.label, run: () => router.push(p.href) }));
    if (hb && s) {
      const proj = Object.entries(hb).filter(([k]) => /(^|\/)projects$/.test(k)).flatMap(([, d]) => Object.entries(d).map(([id, p]) => ({ id, ...p })));
      proj.filter(p => (p.title || '').toLowerCase().includes(s)).slice(0, 6).forEach(p => out.push({ group: 'Home Base projects', label: p.title, hint: p.owner || '', run: () => router.push('/tasks?open=' + p.id) }));
      const pt = Object.fromEntries(proj.map(p => [p.id, p.title]));
      Object.entries(hb).filter(([k]) => /(^|\/)tasks$/.test(k)).flatMap(([, d]) => Object.values(d)).filter(t => !t.done && (t.title || '').toLowerCase().includes(s)).slice(0, 6)
        .forEach(t => out.push({ group: 'Open tasks', label: t.title, hint: pt[t.projectId] || '', run: () => router.push('/tasks?open=' + t.projectId) }));
    }
    if (s) {
      out.push({ group: 'Add', label: `Add “${q.trim()}” to the Home Base inbox`, run: () => add('idea') });
      out.push({ group: 'Add', label: `Add “${q.trim()}” as a sticky on Brainstorm`, run: () => add('sticky') });
    }
    return out;
  }, [q, hb]);
  useEffect(() => { setI(0); }, [q]);
  async function add(kind) {
    const text = q.trim(), now = Date.now(), id = Math.random().toString(36).slice(2, 12);
    setBusy('Adding…');
    if (kind === 'idea') await fetch('/api/homebase', { method: 'POST', body: JSON.stringify({ op: 'set', path: 'ideas', id: 'ck' + id, data: { title: text.slice(0, 140), notes: '', bucket: 'TPC', area: '', category: '', priority: '', target: '', source: 'manual', createdBy: user || '', created: now, updated: now } }) });
    else await fetch('/api/brainstorm', { method: 'POST', body: JSON.stringify({ op: 'upsert', note: { id, kind: 'note', x: 80 + Math.round(Math.random() * 120), y: 80 + Math.round(Math.random() * 120), w: 200, h: 120, text, color: 'yellow', z: now } }) });
    setBusy(kind === 'idea' ? 'Added to the Home Base inbox' : 'Added to Brainstorm'); setTimeout(close, 900);
  }
  function key(e) {
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setI(x => Math.min(items.length - 1, x + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setI(x => Math.max(0, x - 1)); }
    else if (e.key === 'Enter' && items[i]) { e.preventDefault(); const it = items[i]; it.run(); if (it.group !== 'Add') close(); }
  }
  let last = '';
  return (
    <div className="cmdk" onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="box">
        <input ref={inp} value={q} onChange={e => setQ(e.target.value)} onKeyDown={key} placeholder="Search pages, projects and tasks, or type something to add" />
        <div className="res">
          {busy ? <div className="empty">{busy}</div> : items.map((it, n) => {
            const head = it.group !== last ? (last = it.group) : null;
            return <div key={n}>{head && <div className="sec-l">{head}</div>}
              <button className={'it' + (n === i ? ' on' : '')} onMouseEnter={() => setI(n)} onClick={() => { it.run(); if (it.group !== 'Add') close(); }}>{it.label}{it.hint && <span className="k">{it.hint}</span>}</button></div>;
          })}
        </div>
        <div className="foot"><span>↑↓ to move</span><span>Enter to open</span><span>Esc to close</span></div>
      </div>
    </div>
  );
}
