'use client';
import { useEffect, useMemo, useRef, useState } from 'react';

const COLORS = { yellow: '#F6E7A8', orange: '#F7D9B0', blush: '#F2D4C9', lilac: '#DCD6EC', blue: '#CFE1F3', sage: '#CFE0DC', green: '#D7EBC8', white: '#FFFFFF' };
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const today = () => new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const CREATE_TOOLS = ['note', 'text', 'rect', 'ellipse', 'diamond', 'section'];

// ---------- Templates ----------
const MEETINGS = [
  { name: 'Meeting notes', desc: 'Agenda, notes, decisions, action items', meta: 'Attendees', cols: [
    { t: 'Agenda', c: 'blue', n: 3 }, { t: 'Notes', c: 'yellow', n: 4 }, { t: 'Decisions', c: 'sage', n: 2 }, { t: 'Action items', c: 'orange', n: 3, task: true }] },
  { name: 'Weekly marketing sync', desc: 'Wins, numbers, blockers, priorities', meta: 'Attendees', cols: [
    { t: 'Wins last week', c: 'green', n: 2 }, { t: 'Numbers', c: 'blue', labels: ['Leads', 'Cost per lead', 'Ad spend', 'Top post'] },
    { t: 'Blockers', c: 'blush', n: 2 }, { t: 'This week', c: 'yellow', n: 3 }, { t: 'Action items', c: 'orange', n: 3, task: true }] },
  { name: 'Client call notes', desc: 'Needs, buildings discussed, next steps', meta: 'Client and date', cols: [
    { t: 'About them', c: 'lilac', labels: ['Timeline', 'Budget', 'Areas / buildings', 'Must-haves'] }, { t: 'Developments discussed', c: 'sage', n: 3 },
    { t: 'Questions & objections', c: 'blush', n: 3 }, { t: 'Next steps', c: 'orange', n: 3, task: true }] },
  { name: 'Retro', desc: 'What worked, what did not, what to try', cols: [
    { t: 'Went well', c: 'green', n: 3 }, { t: 'Did not go well', c: 'blush', n: 3 }, { t: 'Try next', c: 'blue', n: 3 }, { t: 'Action items', c: 'orange', n: 2, task: true }] },
  { name: 'Project kickoff', desc: 'Goal, audience, deliverables, timeline', cols: [
    { t: 'Goal', c: 'yellow', n: 1 }, { t: 'Audience', c: 'lilac', n: 2 }, { t: 'Deliverables', c: 'blue', n: 3 },
    { t: 'Timeline', c: 'sage', labels: ['Start', 'Review', 'Launch'] }, { t: 'Risks', c: 'blush', n: 2 }, { t: 'Action items', c: 'orange', n: 3, task: true }] },
];
const IDEAS = [
  { name: 'Hook builder', desc: 'Who, why, what is different, the hook', color: 'yellow', row: ['Who is it for?', 'What do they care about?', 'What is different here?', 'Real figure ($ or sq ft)', 'Hook (first 3-6 words)'] },
  { name: 'Ad concept', desc: 'Hook to end card in one row', color: 'sage', row: ['Hook', 'Visual / b-roll', 'Primary text', 'Offer', 'End card'] },
  { name: 'Pain to angle', desc: 'Turn a buyer pain into an angle', color: 'blush', row: ['Pain point', 'Why it happens', 'Our angle', 'Proof'] },
  { name: 'Test plan', desc: 'Hypothesis, A vs B, win metric', color: 'lilac', row: ['Hypothesis', 'Version A', 'Version B', 'Win metric (CPL under $60)'] },
  { name: 'Impact / effort', desc: '2x2 to pick what to do first', matrix: [
    { t: 'Quick wins: high impact, low effort', c: 'green' }, { t: 'Big bets: high impact, high effort', c: 'blue' },
    { t: 'Fill-ins: low impact, low effort', c: 'yellow' }, { t: 'Skip: low impact, high effort', c: 'blush' }] },
  { name: 'Weekly content plan', desc: 'Post ideas Monday to Friday', cols: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(t => ({ t, c: 'yellow', n: 2 })) },
  { name: 'Pros & cons', desc: 'Weigh a decision', cols: [{ t: 'Pros', c: 'green', n: 4 }, { t: 'Cons', c: 'blush', n: 4 }, { t: 'Decision', c: 'sage', n: 1 }] },
];
const previewColors = t => t.matrix ? t.matrix.map(q => q.c) : t.row ? t.row.map(() => t.color) : t.cols.map(c => c.c);

function buildTemplate(t, z0) {
  let z = z0; const out = []; const S = o => out.push({ id: uid(), z: z++, ...o });
  const P = 32, CW = 216, NH = 120, GAP = 14;
  if (t.matrix) {
    const Q = 340;
    S({ kind: 'section', x: 0, y: 0, w: Q * 2 + P * 3, h: Q * 2 + P + 70 + P, text: t.name, color: 'white' });
    t.matrix.forEach((q, i) => {
      const x = P + (i % 2) * (Q + P), y = 70 + Math.floor(i / 2) * (Q + P);
      S({ kind: 'section', x, y, w: Q, h: Q, text: q.t, color: q.c });
      S({ kind: 'note', x: x + 20, y: y + 60, w: 200, h: 110, text: '', color: q.c });
    });
    return out;
  }
  if (t.row) {
    S({ kind: 'section', x: 0, y: 0, w: P * 2 + t.row.length * CW - GAP, h: 70 + NH + 40 + P, text: t.name, color: 'white' });
    t.row.forEach((l, i) => S({ kind: 'note', x: P + i * CW, y: 70, w: CW - GAP, h: NH + 40, text: '', label: l, color: t.color }));
    return out;
  }
  const top = t.meta ? 156 : 70, maxN = Math.max(...t.cols.map(c => c.labels?.length || c.n));
  const w = P * 2 + t.cols.length * CW - GAP;
  S({ kind: 'section', x: 0, y: 0, w, h: top + 40 + maxN * (NH + GAP) + P, text: t.meta ? `${t.name} · ${today()}` : t.name, color: 'white' });
  if (t.meta) S({ kind: 'note', x: P, y: 62, w: w - P * 2, h: 56, text: '', label: t.meta, color: 'white' });
  t.cols.forEach((c, i) => {
    const x = P + i * CW, n = c.labels?.length || c.n;
    S({ kind: 'text', x, y: top, text: c.t, size: 'h' });
    for (let j = 0; j < n; j++) S({ kind: 'note', x, y: top + 34 + j * (NH + GAP), w: CW - GAP, h: NH, text: '', color: c.c, label: c.labels?.[j], ...(c.task ? { task: true } : {}) });
  });
  return out;
}

// ---------- Claude ----------
const RULES = 'TPC rules: hooks first (grab attention in the first 3-6 words), real dollar figures, never name the development in lead-ad visible text, never lead with architect/developer names, call the 10% a "thank you credit" (never "rebate"), no "Register with us", no hedging like "no pressure", no secret-list or gatekeeping language, every link needs UTMs, Leads objective.';
const MODES = {
  expand: 'Expand on this brainstorm board for The Premier Connection (TPC). For each idea give 3 stronger options, then tell me which you would pick and why.',
  debrief: 'Debrief this brainstorm board for The Premier Connection (TPC). Group the ideas into themes, point out gaps and weak spots, and tell me what to drop, what to test first, and why.',
  execute: 'Turn this brainstorm board into execution for The Premier Connection (TPC): ready-to-use ad copy and hooks for the best ideas, plus a short task list with owners. Then ask whether to add the ads to the approvals dash.',
  summary: 'Summarize these meeting notes for The Premier Connection (TPC): key decisions, action items with owners and due dates, open questions, and a short recap message I can send to the team.',
};

export default function Brainstorm() {
  const [notes, setNotes] = useState([]);
  const [sel, setSel] = useState([]);
  const [tool, setTool] = useState('select');
  const [stickyColor, setStickyColor] = useState('yellow');
  const [view, setView] = useState({ x: 0, y: 0, z: 1 });
  const [editing, setEditing] = useState(null);
  const [marquee, setMarquee] = useState(null);
  const [ghost, setGhost] = useState(null);
  const [panel, setPanel] = useState(null);
  const [menu, setMenu] = useState(false);
  const [voteMode, setVoteMode] = useState(false);
  const [full, setFull] = useState(false);
  const [spaceOn, setSpaceOn] = useState(false);
  const [me, setMe] = useState(null);
  const [msg, setMsg] = useState('');
  const [timer, setTimer] = useState(null);
  const [, tick] = useState(0);
  const vp = useRef(), g = useRef(null), els = useRef({}), notesRef = useRef([]), viewRef = useRef(view);
  const undo = useRef([]), redo = useRef([]), clip = useRef(null), lastWrite = useRef(0), lastDown = useRef({}), editBase = useRef(null), space = useRef(false), fitted = useRef(false), q = useRef(Promise.resolve());
  notesRef.current = notes; viewRef.current = view;
  const selSet = useMemo(() => new Set(sel), [sel]);
  const flash = t => { setMsg(t); setTimeout(() => setMsg(''), 3500); };

  // ---------- sync ----------
  const api = body => { lastWrite.current = Date.now(); q.current = q.current.then(() => fetch('/api/brainstorm', { method: 'POST', body: JSON.stringify(body) }).catch(() => {})).then(() => { lastWrite.current = Date.now(); }); return q.current; };
  function sync(prev, next, log) {
    const pm = new Map(prev.map(n => [n.id, n])), nm = new Set(next.map(n => n.id));
    const upserts = next.filter(n => { const p = pm.get(n.id); return !p || JSON.stringify(p) !== JSON.stringify(n); });
    const ids = prev.filter(n => !nm.has(n.id)).map(n => n.id);
    if (upserts.length || ids.length || log) api({ op: 'patch', upserts, ids, log });
  }
  function commit(next, base = notesRef.current, log) {
    undo.current.push(base); if (undo.current.length > 80) undo.current.shift(); redo.current = [];
    notesRef.current = next; setNotes(next); sync(base, next, log);
  }
  const live = list => { notesRef.current = list; setNotes(list); };
  const update = (ids, fn) => commit(notesRef.current.map(n => ids.includes(n.id) ? { ...n, ...fn(n) } : n));
  function travel(from, to) {
    const p = from.current.pop(); if (!p) return;
    to.current.push(notesRef.current); const cur = notesRef.current; live(p); sync(cur, p);
    setSel(s => s.filter(id => p.some(n => n.id === id)));
  }
  const doUndo = () => travel(undo, redo), doRedo = () => travel(redo, undo);

  useEffect(() => {
    fetch('/api/whoami').then(r => r.json()).then(j => setMe(j.name)).catch(() => {});
    const quiet = () => g.current || editBase.current || Date.now() - lastWrite.current < 2500;
    const load = () => {
      if (quiet()) return;
      fetch('/api/brainstorm').then(r => r.json()).then(d => {
        if (!Array.isArray(d) || quiet()) return;
        live(d);
        if (!fitted.current) { fitted.current = true; requestAnimationFrame(() => { fit(d); tick(x => x + 1); }); }
      }).catch(() => {});
    };
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);

  // ---------- geometry ----------
  function box(n) { const el = els.current[n.id]; return { x: n.x, y: n.y, w: el?.offsetWidth || n.w || 200, h: el?.offsetHeight || n.h || 120 }; }
  const center = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
  const within = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const holds = (a, b) => b.x >= a.x && b.y >= a.y && b.x + b.w <= a.x + a.w && b.y + b.h <= a.y + a.h;
  const rect = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  const inside = (s, list) => { const sb = box(s); return list.filter(n => n.id !== s.id && n.kind !== 'line' && within(center(box(n)), sb) && !(n.kind === 'section' && n.w * n.h >= s.w * s.h)); };
  const topZ = () => Math.max(0, ...notesRef.current.map(n => n.z || 0)) + 1;
  const world = e => { const r = vp.current.getBoundingClientRect(), v = viewRef.current; return { x: (e.clientX - r.left - v.x) / v.z, y: (e.clientY - r.top - v.y) / v.z }; };
  function fit(list = notesRef.current) {
    const bs = list.filter(n => n.kind !== 'line').map(box); const r = vp.current?.getBoundingClientRect(); if (!r) return;
    if (!bs.length) return setView({ x: 0, y: 0, z: 1 });
    const x0 = Math.min(...bs.map(b => b.x)), y0 = Math.min(...bs.map(b => b.y)), x1 = Math.max(...bs.map(b => b.x + b.w)), y1 = Math.max(...bs.map(b => b.y + b.h));
    const z = clamp(Math.min((r.width - 120) / (x1 - x0 || 1), (r.height - 160) / (y1 - y0 || 1)), 0.15, 1.25);
    setView({ z, x: (r.width - (x1 - x0) * z) / 2 - x0 * z, y: (r.height - (y1 - y0) * z) / 2 - y0 * z - 20 });
  }
  const zoomAt = (f, cx, cy) => setView(v => { const z = clamp(v.z * f, 0.15, 3), k = z / v.z; return { z, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k }; });
  const zoomCenter = f => { const r = vp.current.getBoundingClientRect(); zoomAt(f, r.width / 2, r.height / 2); };

  useEffect(() => {
    const el = vp.current;
    const h = e => {
      if (e.target.closest?.('.bspanel')) return;
      e.preventDefault(); const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
      else setView(v => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
    };
    el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h);
  }, []);
  useEffect(() => { requestAnimationFrame(() => tick(x => x + 1)); }, [notes.length, full]);

  // ---------- create / edit ----------
  function create(kind, p, extra = {}) {
    const base = { id: uid(), z: topZ(), text: '' };
    if (kind === 'note') return { ...base, kind, x: Math.round(p.x - 100), y: Math.round(p.y - 60), w: 200, h: 120, color: stickyColor, ...extra };
    if (kind === 'text') return { ...base, kind, x: Math.round(p.x), y: Math.round(p.y - 16), size: 'm', ...extra };
    if (kind === 'section') return { ...base, kind, x: Math.round(p.x), y: Math.round(p.y), w: 1, h: 1, text: 'Section', color: 'white', ...extra };
    return { ...base, kind: 'shape', shape: kind, x: Math.round(p.x), y: Math.round(p.y), w: 1, h: 1, color: 'blue', ...extra };
  }
  function startEdit(id) { if (!editBase.current) editBase.current = notesRef.current; setEditing(id); setSel([id]); }
  function finishEdit() {
    const base = editBase.current, id = editing; editBase.current = null; setEditing(null); if (!base) return;
    const cur = notesRef.current, n = cur.find(x => x.id === id);
    if (n && (n.kind === 'text' || n.kind === 'label') && !n.text.trim()) return commit(cur.filter(x => x.id !== id), base);
    if (JSON.stringify(base) !== JSON.stringify(cur)) commit(cur, base);
  }
  const setText = (id, text) => live(notesRef.current.map(n => n.id === id ? { ...n, text } : n));
  function addAt(kind, p) { const n = create(kind, p); commit([...notesRef.current, n]); startEdit(n.id); setTool('select'); }

  // ---------- pointer ----------
  function bgDown(e) {
    if (e.target.closest('.bsui')) return;
    if (editing) finishEdit();
    setMenu(false); if (panel && panel !== 'timer') setPanel(null);
    const p = world(e); vp.current.setPointerCapture(e.pointerId);
    if (e.button === 1 || tool === 'hand' || space.current) { g.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v: viewRef.current }; return; }
    if (tool === 'note' || tool === 'text') return addAt(tool, p);
    if (CREATE_TOOLS.includes(tool)) { const base = notesRef.current, n = create(tool, p); live([...base, n]); setSel([n.id]); g.current = { type: 'create', id: n.id, p0: p, base }; return; }
    const now = Date.now();
    if (lastDown.current.id === 'bg' && now - lastDown.current.t < 350) { lastDown.current = {}; return addAt('note', p); }
    lastDown.current = { id: 'bg', t: now };
    if (!e.shiftKey) setSel([]);
    g.current = { type: 'marquee', p0: p, add: e.shiftKey ? sel : [] };
  }
  function elDown(e, n) {
    if (e.button === 1 || tool === 'hand' || space.current || CREATE_TOOLS.includes(tool)) return;
    e.stopPropagation(); setMenu(false);
    if (editing === n.id) return;
    if (editing) finishEdit();
    vp.current.setPointerCapture(e.pointerId);
    const p = world(e);
    if (voteMode && n.kind === 'note') return vote(n);
    if (tool === 'line' && n.kind !== 'line') { g.current = { type: 'connect', from: n.id }; setGhost({ from: n.id, ...p }); return; }
    const now = Date.now();
    if (lastDown.current.id === n.id && now - lastDown.current.t < 350 && n.kind !== 'line') { lastDown.current = {}; startEdit(n.id); return; }
    lastDown.current = { id: n.id, t: now };
    let ids = sel;
    if (e.shiftKey) { ids = selSet.has(n.id) ? sel.filter(i => i !== n.id) : [...sel, n.id]; setSel(ids); if (!ids.includes(n.id)) return; }
    else if (!selSet.has(n.id)) { ids = [n.id]; setSel(ids); }
    if (n.kind === 'line') return;
    const base = notesRef.current, move = new Set(ids);
    for (const s of base) if (move.has(s.id) && s.kind === 'section') inside(s, base).forEach(m => move.add(m.id));
    g.current = { type: 'move', p0: p, base, move, moved: false };
  }
  function rzDown(e, n) {
    e.stopPropagation(); vp.current.setPointerCapture(e.pointerId);
    const b = box(n); g.current = { type: 'resize', id: n.id, p0: world(e), w0: b.w, h0: n.kind === 'note' ? (n.h || 120) : b.h, base: notesRef.current };
  }
  function pMove(e) {
    const G = g.current; if (!G) return;
    if (G.type === 'pan') return setView({ ...G.v, x: G.v.x + e.clientX - G.sx, y: G.v.y + e.clientY - G.sy });
    const p = world(e), dx = p.x - G.p0?.x, dy = p.y - G.p0?.y;
    if (G.type === 'move') {
      if (!G.moved && Math.hypot(dx, dy) * viewRef.current.z < 3) return;
      G.moved = true; live(G.base.map(n => G.move.has(n.id) ? { ...n, x: Math.round(n.x + dx), y: Math.round(n.y + dy) } : n));
    } else if (G.type === 'marquee') setMarquee(rect(G.p0, p));
    else if (G.type === 'create') { const r = rect(G.p0, p); live(notesRef.current.map(n => n.id === G.id ? { ...n, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) } : n)); }
    else if (G.type === 'resize') live(notesRef.current.map(n => n.id === G.id ? { ...n, w: Math.round(Math.max(60, G.w0 + dx)), h: Math.round(Math.max(40, G.h0 + dy)) } : n));
    else if (G.type === 'connect') setGhost({ from: G.from, ...p });
  }
  function pUp(e) {
    const G = g.current; g.current = null; if (!G) return;
    const p = world(e);
    if (G.type === 'move' && G.moved) commit(notesRef.current, G.base);
    else if (G.type === 'resize') commit(notesRef.current, G.base);
    else if (G.type === 'marquee') {
      setMarquee(null); const r = rect(G.p0, p); if (r.w * view.z < 4 && r.h * view.z < 4) return;
      const hit = notesRef.current.filter(n => n.kind !== 'line' && (n.kind === 'section' ? holds(r, box(n)) : overlap(r, box(n)))).map(n => n.id);
      setSel([...new Set([...G.add, ...hit])]);
    } else if (G.type === 'create') {
      let list = notesRef.current; const n = list.find(x => x.id === G.id);
      if (n && n.w < 12 && n.h < 12) list = list.map(x => x.id === G.id ? { ...x, ...(x.kind === 'section' ? { w: 640, h: 420 } : { w: 180, h: 120, x: x.x - 90, y: x.y - 60 }) } : x);
      commit(list, G.base); setTool('select');
    } else if (G.type === 'connect') {
      setGhost(null);
      const cands = [...notesRef.current].filter(n => n.kind !== 'line' && n.id !== G.from).sort((a, b) => (a.kind === 'section') - (b.kind === 'section') || (b.z || 0) - (a.z || 0));
      const t = cands.find(n => within(p, box(n)));
      if (t && !notesRef.current.some(l => l.kind === 'line' && l.from === G.from && l.to === t.id)) commit([...notesRef.current, { id: uid(), kind: 'line', from: G.from, to: t.id, z: 0 }]);
    }
  }

  // ---------- actions ----------
  function vote(n) {
    if (!me) return flash('Pick who you are in the sidebar first');
    const v = n.votes || []; update([n.id], () => ({ votes: v.includes(me) ? v.filter(x => x !== me) : [...v, me] }));
  }
  function delSel() {
    if (!sel.length) return; const s = new Set(sel);
    commit(notesRef.current.filter(n => !s.has(n.id) && !(n.kind === 'line' && (s.has(n.from) || s.has(n.to))))); setSel([]);
  }
  function copySel() {
    const list = notesRef.current, s = new Set(sel);
    list.filter(n => s.has(n.id) && n.kind === 'section').forEach(sec => inside(sec, list).forEach(m => s.add(m.id)));
    clip.current = list.filter(n => s.has(n.id) || (n.kind === 'line' && s.has(n.from) && s.has(n.to)));
  }
  function paste() {
    const c = clip.current; if (!c?.length) return;
    const map = {}; c.forEach(n => { map[n.id] = uid(); }); let z = topZ();
    const add = c.map(n => {
      const { by, at, votes, sent, ...rest } = n;
      return n.kind === 'line' ? { ...rest, id: map[n.id], from: map[n.from], to: map[n.to] } : { ...rest, id: map[n.id], x: n.x + 30, y: n.y + 30, z: z++ };
    });
    commit([...notesRef.current, ...add]); setSel(add.filter(n => n.kind !== 'line').map(n => n.id)); clip.current = add;
  }
  function nudge(dx, dy) {
    const list = notesRef.current, s = new Set(sel);
    list.filter(n => s.has(n.id) && n.kind === 'section').forEach(sec => inside(sec, list).forEach(m => s.add(m.id)));
    commit(list.map(n => s.has(n.id) && n.kind !== 'line' ? { ...n, x: n.x + dx, y: n.y + dy } : n));
  }
  async function toTask(n) {
    const t = (n.text || n.label || 'Idea').trim(), first = t.split('\n')[0].slice(0, 140), now = Date.now();
    const data = { title: first, notes: t.length > first.length ? t.slice(0, 400) : (n.label ? n.label : ''), bucket: 'TPC', area: '', category: '', priority: '', target: '', source: 'brainstorm', createdBy: me || '', created: now, updated: now };
    try { const r = await fetch('/api/homebase', { method: 'POST', body: JSON.stringify({ op: 'set', path: 'ideas', id: 'bs' + uid() + uid(), data }) }); return r.ok; } catch { return false; }
  }
  async function sendOne(n) { if (await toTask(n)) { update([n.id], () => ({ sent: true })); flash('Added to the Home Base inbox'); } else flash('Could not reach Home Base'); }
  const actions = notes.filter(n => n.task && !n.sent && !n.done && (n.text || '').trim());
  async function sendActions() {
    const ok = []; for (const n of actions) if (await toTask(n)) ok.push(n.id);
    if (ok.length) update(ok, () => ({ sent: true }));
    flash(ok.length ? `Sent ${ok.length} action item${ok.length > 1 ? 's' : ''} to the Home Base inbox` : 'Could not reach Home Base');
  }
  function placeTemplate(t) {
    setPanel(null);
    const list = buildTemplate(t, topZ()), bs = notesRef.current.filter(n => n.kind !== 'line').map(box);
    let ox, oy;
    if (bs.length) { ox = Math.max(...bs.map(b => b.x + b.w)) + 120; oy = Math.min(...bs.map(b => b.y)); }
    else { const r = vp.current.getBoundingClientRect(), v = viewRef.current, w = Math.max(...list.map(n => n.x + (n.w || 200))), h = Math.max(...list.map(n => n.y + (n.h || 40))); ox = (r.width / 2 - v.x) / v.z - w / 2; oy = (r.height / 2 - v.y) / v.z - h / 2; }
    const add = list.map(n => ({ ...n, x: Math.round(n.x + ox), y: Math.round(n.y + oy) }));
    commit([...notesRef.current, ...add], undefined, `added the ${t.name} template to the brainstorm board`);
    setSel([]); setTool('select'); setTimeout(() => fit(add), 30);
  }
  function startTimer(min) { setPanel(null); setTimer({ end: Date.now() + min * 60000, running: true }); }
  useEffect(() => {
    if (!timer?.running) return;
    const t = setInterval(() => {
      if (timer.end - Date.now() <= 0) {
        setTimer({ left: 0, running: false, done: true }); flash("Time's up");
        try { const a = new AudioContext(), o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.5); } catch {}
      } else tick(x => x + 1);
    }, 500);
    return () => clearInterval(t);
  }, [timer]);
  const timeLeft = timer ? Math.max(0, timer.running ? timer.end - Date.now() : timer.left) : 0;
  const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  // ---------- keyboard ----------
  useEffect(() => {
    const kd = e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (e.key === 'Escape') { if (typing) e.target.blur(); else if (panel) setPanel(null); else if (sel.length) setSel([]); else if (full) setFull(false); setTool('select'); setVoteMode(false); return; }
      if (typing) return;
      const mod = e.metaKey || e.ctrlKey, k = e.key.toLowerCase();
      if (e.code === 'Space') { e.preventDefault(); if (!space.current) { space.current = true; setSpaceOn(true); } return; }
      if (mod && k === 'z') { e.preventDefault(); return e.shiftKey ? doRedo() : doUndo(); }
      if (mod && k === 'y') { e.preventDefault(); return doRedo(); }
      if (mod && k === 'd') { e.preventDefault(); copySel(); return paste(); }
      if (mod && k === 'c') return copySel();
      if (mod && k === 'v') { if (clip.current) { e.preventDefault(); paste(); } return; }
      if (mod && k === 'a') { e.preventDefault(); return setSel(notesRef.current.filter(n => n.kind !== 'line').map(n => n.id)); }
      if (mod && (k === '=' || k === '+')) { e.preventDefault(); return zoomCenter(1.2); }
      if (mod && k === '-') { e.preventDefault(); return zoomCenter(1 / 1.2); }
      if (mod && k === '0') { e.preventDefault(); return setView(v => ({ ...v, z: 1 })); }
      if (mod) return;
      if (e.shiftKey && e.code === 'Digit1') return fit();
      if (k === 'delete' || k === 'backspace') { e.preventDefault(); return delSel(); }
      if (k === 'enter' && sel.length === 1) { e.preventDefault(); return startEdit(sel[0]); }
      if (e.key.startsWith('Arrow') && sel.length) { e.preventDefault(); const d = e.shiftKey ? 10 : 1; return nudge(k === 'arrowleft' ? -d : k === 'arrowright' ? d : 0, k === 'arrowup' ? -d : k === 'arrowdown' ? d : 0); }
      const map = { v: 'select', h: 'hand', s: 'note', t: 'text', r: 'rect', o: 'ellipse', x: 'section', l: 'line' };
      if (map[k]) setTool(map[k]);
    };
    const ku = e => { if (e.code === 'Space') { space.current = false; setSpaceOn(false); } };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  });

  // ---------- Claude ----------
  function boardText() {
    const list = notesRef.current, items = list.filter(n => n.kind !== 'line'), secs = items.filter(n => n.kind === 'section');
    const home = new Map();
    for (const n of items) {
      const c = center(box(n)), a = (n.w || 0) * (n.h || 0);
      const cand = secs.filter(s => s.id !== n.id && within(c, box(s)) && (n.kind !== 'section' || s.w * s.h > a)).sort((x, y) => x.w * x.h - y.w * y.h);
      if (cand[0]) home.set(n.id, cand[0].id);
    }
    const ord = (a, b) => Math.round(a.x / 150) - Math.round(b.x / 150) || a.y - b.y;
    const fmt = n => {
      const t = (n.text || '').trim(); if (!t) return null;
      if (n.kind === 'note') return `- ${n.task ? (n.done ? '[x] ' : '[ ] ') : ''}${n.label ? n.label + ': ' : ''}${t}${n.votes?.length ? ` (${n.votes.length} vote${n.votes.length > 1 ? 's' : ''})` : ''}`;
      if (n.kind === 'shape') return '- ' + t;
      return '### ' + t;
    };
    const out = [];
    const walk = (id, d) => {
      const kids = items.filter(n => (home.get(n.id) || null) === id).sort((a, b) => (a.kind === 'section') - (b.kind === 'section') || ord(a, b));
      for (const n of kids) {
        if (n.kind === 'section') { out.push('', '#'.repeat(Math.min(d + 2, 4)) + ' ' + (n.text || 'Section')); walk(n.id, d + 1); }
        else { const f = fmt(n); if (f) out.push(f); }
      }
    };
    walk(null, 0);
    const name = id => { const n = list.find(x => x.id === id); return (n?.text || n?.label || 'item').split('\n')[0].slice(0, 50); };
    const lines = list.filter(n => n.kind === 'line');
    if (lines.length) out.push('', '## Connections', ...lines.map(l => `- ${name(l.from)} → ${name(l.to)}`));
    return out.join('\n').trim();
  }
  async function sendToClaude(mode) {
    setMenu(false);
    const text = `${MODES[mode]}\n\n${RULES}\n\nBOARD:\n${boardText() || '(empty board)'}`;
    try { await navigator.clipboard.writeText(text); } catch {}
    const url = 'https://claude.ai/new?q=' + encodeURIComponent(text);
    window.open(url.length < 7500 ? url : 'https://claude.ai/new', '_blank');
    flash(url.length < 7500 ? 'Opened in Claude. Also copied.' : 'Board copied. Paste it into the new Claude chat.');
  }
  const openClaude = () => window.open('https://claude.ai/new?q=' + encodeURIComponent('Brainstorm with me for The Premier Connection (TPC), new-construction condos in South Florida. ' + RULES + ' Ask me what we are working on.'), '_blank');

  // ---------- render helpers ----------
  const ordered = [...notes].sort((a, b) => (a.z || 0) - (b.z || 0));
  const sections = ordered.filter(n => n.kind === 'section'), lines = ordered.filter(n => n.kind === 'line'), others = ordered.filter(n => n.kind !== 'section' && n.kind !== 'line');
  const byId = new Map(notes.map(n => [n.id, n]));
  const clipPt = (R, c, t) => { const dx = t.x - c.x, dy = t.y - c.y; if (!dx && !dy) return c; const s = Math.min(dx ? R.w / 2 / Math.abs(dx) : Infinity, dy ? R.h / 2 / Math.abs(dy) : Infinity); return { x: c.x + dx * s, y: c.y + dy * s }; };
  const ref = id => el => { if (el) els.current[id] = el; else delete els.current[id]; };
  const one = sel.length === 1 ? byId.get(sel[0]) : null;
  const showRz = n => one?.id === n.id && !editing && ['note', 'shape', 'section'].includes(n.kind);
  const focusEl = el => { if (el && document.activeElement !== el) setTimeout(() => { el.focus(); el.select?.(); }, 0); };
  const editor = n => <textarea ref={focusEl} value={n.text || ''} placeholder="Type…" onBlur={finishEdit} onChange={e => setText(n.id, e.target.value)} onKeyDown={e => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) e.target.blur(); }} />;
  const common = n => ({ ref: ref(n.id), onPointerDown: e => elDown(e, n) });
  const fsz = t => { const l = (t || '').length; return l < 30 ? 18 : l < 90 ? 15 : 13; };

  // context toolbar
  const selItems = notes.filter(n => selSet.has(n.id) && n.kind !== 'line');
  let ctx = null;
  if (sel.length && !editing && !marquee && !(g.current?.moved)) {
    const bs = selItems.map(box);
    if (bs.length) { const x0 = Math.min(...bs.map(b => b.x)), x1 = Math.max(...bs.map(b => b.x + b.w)), y0 = Math.min(...bs.map(b => b.y)); ctx = { left: ((x0 + x1) / 2) * view.z + view.x, top: Math.max(56, y0 * view.z + view.y - 14) }; }
    else if (one?.kind === 'line') { const a = byId.get(one.from), b = byId.get(one.to); if (a && b) { const c1 = center(box(a)), c2 = center(box(b)); ctx = { left: ((c1.x + c2.x) / 2) * view.z + view.x, top: ((c1.y + c2.y) / 2) * view.z + view.y - 14 }; } }
  }
  const colorable = selItems.filter(n => ['note', 'shape', 'section'].includes(n.kind));
  const toolBtn = (id, label, title) => <button className={'tb' + (tool === id ? ' on' : '')} title={title} onClick={() => { setTool(id); setVoteMode(false); }}>{label}</button>;
  const cursor = tool === 'hand' || spaceOn ? (g.current?.type === 'pan' ? 'grabbing' : 'grab') : CREATE_TOOLS.includes(tool) || tool === 'line' ? 'crosshair' : voteMode ? 'pointer' : 'default';

  return (
    <div className="stack">
      <div className="head" style={{ marginBottom: 0 }}>
        <div><h1>Brainstorm</h1><div className="sub">Shared whiteboard. Double-click anywhere for a sticky, drop in a template for meetings, then take it to Claude.</div></div>
        <div className="row">
          <span className="sub">{msg}</span>
          {actions.length > 0 && <button className="sec" onClick={sendActions}>Send {actions.length} action item{actions.length > 1 ? 's' : ''} to Home Base</button>}
          <button className="sec" onClick={openClaude}>Brainstorm in Claude</button>
          <div style={{ position: 'relative' }}>
            <button onClick={() => setMenu(!menu)}>Send board to Claude ▾</button>
            {menu && <div className="menu" style={{ left: 'auto', right: 0 }}>
              <button onClick={() => sendToClaude('summary')}><b>Meeting summary</b><span>Decisions, action items, recap message</span></button>
              <button onClick={() => sendToClaude('expand')}><b>Expand</b><span>3 stronger options per idea</span></button>
              <button onClick={() => sendToClaude('debrief')}><b>Debrief</b><span>Themes, gaps, what to test first</span></button>
              <button onClick={() => sendToClaude('execute')}><b>Execute</b><span>Copy, hooks and a task list</span></button>
            </div>}
          </div>
        </div>
      </div>

      <div ref={vp} className={'bsvp' + (full ? ' full' : '')} style={{ cursor, backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${22 * view.z}px ${22 * view.z}px` }}
        onPointerDown={bgDown} onMouseDown={e => { if (!/TEXTAREA|INPUT/.test(e.target.tagName)) e.preventDefault(); }} onPointerMove={pMove} onPointerUp={pUp} onPointerCancel={pUp} onContextMenu={e => e.preventDefault()}>
        <div className="world" style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.z})` }}>
          {sections.map(n => (
            <div key={n.id} ref={ref(n.id)} className={'el sx' + (selSet.has(n.id) ? ' sel' : '')} style={{ left: n.x, top: n.y, width: n.w, height: n.h, background: COLORS[n.color] + (n.color === 'white' ? '99' : '66') }}>
              <div className="sxt" onPointerDown={e => elDown(e, n)}>{editing === n.id ? <input ref={focusEl} value={n.text} onBlur={finishEdit} onChange={e => setText(n.id, e.target.value)} onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); }} /> : (n.text || 'Section')}</div>
              {showRz(n) && <div className="rz" onPointerDown={e => rzDown(e, n)} />}
            </div>))}

          <svg className="wl" width="1" height="1">
            <defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
            {lines.map(l => {
              const a = byId.get(l.from), b = byId.get(l.to); if (!a || !b) return null;
              const A = box(a), B = box(b), p1 = clipPt(A, center(A), center(B)), p2 = clipPt(B, center(B), center(A)), d = `M${p1.x},${p1.y} L${p2.x},${p2.y}`;
              return <g key={l.id} onPointerDown={e => elDown(e, l)}>
                <path d={d} stroke="transparent" strokeWidth={16} style={{ pointerEvents: 'stroke', cursor: 'pointer' }} />
                <path d={d} stroke={selSet.has(l.id) ? '#4C7BF4' : '#8A7D6B'} strokeWidth={2} fill="none" markerEnd="url(#ah)" />
              </g>;
            })}
            {ghost && byId.get(ghost.from) && (() => { const c = center(box(byId.get(ghost.from))); return <path d={`M${c.x},${c.y} L${ghost.x},${ghost.y}`} stroke="#4C7BF4" strokeWidth={2} strokeDasharray="6 4" fill="none" markerEnd="url(#ah)" />; })()}
          </svg>

          {others.map(n => {
            const s = selSet.has(n.id) ? ' sel' : '';
            if (n.kind === 'text' || n.kind === 'label') return (
              <div key={n.id} {...common(n)} className={'el tx sz-' + (n.kind === 'label' ? 'm' : n.size || 'm') + s} style={{ left: n.x, top: n.y }}>
                {editing === n.id ? editor(n) : (n.text || <span className="ph">Text</span>)}
              </div>);
            if (n.kind === 'shape') {
              const w = n.w || 160, h = n.h || 100, fill = COLORS[n.color] || COLORS.blue;
              return (
                <div key={n.id} {...common(n)} className={'el shp' + s} style={{ left: n.x, top: n.y, width: w, height: h }}>
                  <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
                    {n.shape === 'ellipse' ? <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 1} ry={h / 2 - 1} fill={fill} stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />
                      : n.shape === 'diamond' ? <polygon points={`${w / 2},1 ${w - 1},${h / 2} ${w / 2},${h - 1} 1,${h / 2}`} fill={fill} stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />
                        : <rect x="1" y="1" width={w - 2} height={h - 2} rx="10" fill={fill} stroke="rgba(0,0,0,.25)" strokeWidth="1.5" />}
                  </svg>
                  <div className="shpt">{editing === n.id ? editor(n) : n.text}</div>
                  {showRz(n) && <div className="rz" onPointerDown={e => rzDown(e, n)} />}
                </div>);
            }
            return (
              <div key={n.id} {...common(n)} className={'el st' + s + (n.done ? ' done' : '')} style={{ left: n.x, top: n.y, width: n.w || 200, minHeight: n.h || 120, background: COLORS[n.color] || COLORS.yellow, fontSize: fsz(n.text) }}>
                {n.label && <div className="stl">{n.label}</div>}
                <div className="chk">
                  {n.task && <input type="checkbox" checked={!!n.done} onPointerDown={e => e.stopPropagation()} onChange={() => update([n.id], x => ({ done: !x.done }))} />}
                  {editing === n.id ? editor(n) : <div className="stt">{n.text || (n.task ? <span className="ph">Action item and owner</span> : <span className="ph hv">Double-click to type</span>)}</div>}
                </div>
                <div className="stf">
                  <span>{n.by && <span className="av" title={n.by}>{n.by[0]}</span>}{n.sent && <span className="tag">In Home Base</span>}</span>
                  {n.votes?.length > 0 && <span className={'vt' + (n.votes.includes(me) ? ' mine' : '')} title={n.votes.join(', ')}>👍 {n.votes.length}</span>}
                </div>
                {showRz(n) && <div className="rz" onPointerDown={e => rzDown(e, n)} />}
              </div>);
          })}
          {marquee && <div className="mq" style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h }} />}
        </div>

        {!notes.length && <div className="bsempty"><div className="bsui">
          <h2>Start with a blank board or a template</h2>
          <div className="sub" style={{ margin: '6px 0 14px' }}>Double-click anywhere to add a sticky.</div>
          <div className="row" style={{ justifyContent: 'center' }}><button onClick={() => placeTemplate(MEETINGS[0])}>Meeting notes</button><button className="sec" onClick={() => setPanel('templates')}>All templates</button></div>
        </div></div>}

        {/* context toolbar */}
        {ctx && <div className="ctx bsui bsbox" style={{ left: ctx.left, top: ctx.top }}>
          {colorable.length > 0 && Object.keys(COLORS).map(c => <button key={c} className={'sw' + (colorable.every(n => n.color === c) ? ' on' : '')} style={{ background: COLORS[c] }} title={c} onClick={() => update(colorable.map(n => n.id), () => ({ color: c }))} />)}
          {colorable.length > 0 && <span className="tbsep" />}
          {one?.kind === 'text' && ['s', 'm', 'l', 'h'].map(z => <button key={z} className={'tb' + ((one.size || 'm') === z ? ' on' : '')} onClick={() => update([one.id], () => ({ size: z }))}>{{ s: 'S', m: 'M', l: 'L', h: 'Label' }[z]}</button>)}
          {one?.kind === 'shape' && [['rect', '▢'], ['ellipse', '◯'], ['diamond', '◇']].map(([k, l]) => <button key={k} className={'tb' + (one.shape === k ? ' on' : '')} onClick={() => update([one.id], () => ({ shape: k }))}>{l}</button>)}
          {one?.kind === 'note' && <>
            <button className={'tb' + (one.votes?.includes(me) ? ' on' : '')} title="Vote" onClick={() => vote(one)}>👍 {one.votes?.length || ''}</button>
            <button className={'tb' + (one.task ? ' on' : '')} title="Make it an action item" onClick={() => update([one.id], x => ({ task: !x.task }))}>☑ Action</button>
            <button className="tb" title="Send to the Home Base Ideas Inbox" onClick={() => sendOne(one)}>→ Home Base</button>
          </>}
          {one?.kind !== 'line' && <>
            <button className="tb" title="Bring to front" onClick={() => { const z = topZ(); update(sel, () => ({ z })); }}>⤒</button>
            <button className="tb" title="Duplicate (Ctrl/Cmd+D)" onClick={() => { copySel(); paste(); }}>⧉</button>
          </>}
          <button className="tb" title="Delete" onClick={delSel}>🗑</button>
        </div>}

        {/* top-left: vote / timer */}
        <div className="bsfloat bsui" style={{ left: 12, top: 12 }}>
          {voteMode && <div className="bsbox" style={{ padding: '4px 4px 4px 12px' }}><span className="sub" style={{ color: 'var(--fg)' }}>Voting: click stickies to vote{me ? ` as ${me}` : ''}</span><button className="tb" onClick={() => setVoteMode(false)}>Done</button></div>}
          {timer && <div className={'bsbox' + (timer.done ? ' ding' : '')}>
            <span className="timer" style={{ padding: '0 8px' }}>{mmss(timeLeft)}</span>
            {!timer.done && <button className="tb" onClick={() => setTimer(timer.running ? { left: timer.end - Date.now(), running: false } : { end: Date.now() + timer.left, running: true })}>{timer.running ? 'Pause' : 'Resume'}</button>}
            <button className="tb" onClick={() => setTimer(null)}>✕</button>
          </div>}
        </div>

        {/* top-right: history + zoom */}
        <div className="bsfloat bsui" style={{ right: 12, top: 12 }}>
          <div className="bsbox">
            <button className="tb" title="Undo (Ctrl/Cmd+Z)" onClick={doUndo}>↶</button>
            <button className="tb" title="Redo (Ctrl/Cmd+Shift+Z)" onClick={doRedo}>↷</button>
          </div>
          <div className="bsbox">
            <button className="tb" onClick={() => zoomCenter(1 / 1.2)}>−</button>
            <button className="tb" title="Reset to 100%" onClick={() => setView(v => ({ ...v, z: 1 }))} style={{ minWidth: 54 }}>{Math.round(view.z * 100)}%</button>
            <button className="tb" onClick={() => zoomCenter(1.2)}>+</button>
            <button className="tb" title="Zoom to fit (Shift+1)" onClick={() => fit()}>⤢</button>
          </div>
          <div className="bsbox">
            <button className="tb" title={full ? 'Exit full screen' : 'Full screen'} onClick={() => setFull(!full)}>{full ? '⤡' : '⛶'}</button>
            <button className="tb" title="Shortcuts" onClick={() => setPanel(panel === 'help' ? null : 'help')}>?</button>
            <button className="tb" title="Clear board" onClick={() => { if (confirm('Clear the whole board? You can undo this.')) { commit([], undefined, 'cleared the brainstorm board'); setSel([]); } }}>Clear</button>
          </div>
        </div>

        {/* bottom toolbar */}
        <div className="bstb bsui">
          {tool === 'note' && <div className="bsbox stpal">{Object.keys(COLORS).map(c => <button key={c} className={'sw' + (stickyColor === c ? ' on' : '')} style={{ background: COLORS[c] }} title={c} onClick={() => setStickyColor(c)} />)}<span className="sub" style={{ padding: '0 6px' }}>Click the board to place</span></div>}
          <div className="bsbox">
            {toolBtn('select', '↖', 'Select (V)')}
            {toolBtn('hand', '✋', 'Pan (H, or hold Space)')}
            <span className="tbsep" />
            <button className={'tb' + (tool === 'note' ? ' on' : '')} title="Sticky note (S)" onClick={() => { setTool('note'); setVoteMode(false); }}><span className="swi" style={{ background: COLORS[stickyColor] }} />Sticky</button>
            {toolBtn('text', 'T', 'Text (T)')}
            {toolBtn('rect', '▢', 'Rectangle (R)')}
            {toolBtn('ellipse', '◯', 'Circle (O)')}
            {toolBtn('section', '⌗ Section', 'Section (X): drag to draw')}
            {toolBtn('line', '↗ Connect', 'Connector (L): drag from one item to another')}
            <span className="tbsep" />
            <button className={'tb' + (panel === 'templates' ? ' on' : '')} onClick={() => setPanel(panel === 'templates' ? null : 'templates')}>▤ Templates</button>
            <button className={'tb' + (voteMode ? ' on' : '')} title="Dot voting" onClick={() => { setVoteMode(!voteMode); setTool('select'); setSel([]); }}>👍 Vote</button>
            <div style={{ position: 'relative' }}>
              <button className={'tb' + (panel === 'timer' ? ' on' : '')} onClick={() => setPanel(panel === 'timer' ? null : 'timer')}>⏱ Timer</button>
              {panel === 'timer' && <div className="bspanel" style={{ bottom: 'calc(100% + 12px)', left: '50%', transform: 'translateX(-50%)', padding: 8, display: 'flex', gap: 4 }}>
                {[1, 3, 5, 10, 15, 25].map(m => <button key={m} className="tb" onClick={() => startTimer(m)}>{m}m</button>)}
              </div>}
            </div>
          </div>
        </div>

        {panel === 'templates' && <div className="bspanel bsui" style={{ left: '50%', bottom: 80, transform: 'translateX(-50%)', width: 'min(860px, calc(100% - 24px))', maxHeight: 'calc(100% - 110px)' }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 10 }}><h3>Templates</h3><button className="tb" onClick={() => setPanel(null)}>✕</button></div>
          {[['Meetings', MEETINGS], ['Ideas & ads', IDEAS]].map(([h, list]) => <div key={h} style={{ marginBottom: 14 }}>
            <div className="lbl">{h}</div>
            <div className="tplg">{list.map(t => <button key={t.name} className="tpl" onClick={() => placeTemplate(t)}>
              <div className="tplp">{previewColors(t).map((c, i) => <i key={i} style={{ background: COLORS[c] }} />)}</div>
              <b>{t.name}</b><span>{t.desc}</span>
            </button>)}</div>
          </div>)}
        </div>}

        {panel === 'help' && <div className="bspanel bsui" style={{ right: 12, top: 60, width: 300 }}>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}><h3>Shortcuts</h3><button className="tb" onClick={() => setPanel(null)}>✕</button></div>
          <table className="keys"><tbody>
            {[['Double-click board', 'New sticky'], ['Double-click item', 'Edit text'], ['Drag empty space', 'Select several'], ['Shift + click', 'Add to selection'], ['Space + drag / scroll', 'Pan'], ['Ctrl/Cmd + scroll, pinch', 'Zoom'], ['Shift + 1', 'Zoom to fit'], ['V H S T R O X L', 'Select, pan, sticky, text, rect, circle, section, connect'], ['Ctrl/Cmd + Z / Shift+Z', 'Undo / redo'], ['Ctrl/Cmd + D, C, V', 'Duplicate, copy, paste'], ['Arrows (Shift = 10px)', 'Nudge'], ['Delete', 'Delete'], ['Ctrl/Cmd + Enter, Esc', 'Finish typing']].map(([k, v]) => <tr key={k}><td><b>{k}</b></td><td>{v}</td></tr>)}
          </tbody></table>
        </div>}
      </div>
    </div>
  );
}
