'use client';
import { useEffect, useRef, useState } from 'react';
import { Sample } from '../../components/Bits';
const base = { tiles: [
  { id: 'g1', label: 'TPC leads this month', value: 0, goal: 100 },
  { id: 'g2', label: 'Posts published', value: 0, goal: 20 },
  { id: 'g3', label: 'Ads approved and live', value: 0, goal: 6 },
], notes: '' };

export default function Perf({ me, initial, auto, live }) {
  const [d, setD] = useState(initial || base), [state, setState] = useState(''), first = useRef(true), t = useRef();
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setState('Saving…'); clearTimeout(t.current);
    t.current = setTimeout(async () => { const r = await fetch('/api/performance', { method: 'PUT', body: JSON.stringify(d) }); setState(r.ok ? 'Saved' : 'Didn’t save. Check your connection.'); }, 700);
  }, [d]);
  const upd = (i, k, v) => setD({ ...d, tiles: d.tiles.map((x, j) => (j === i ? { ...x, [k]: v } : x)) });
  const bump = (i, n) => upd(i, 'value', Math.max(0, (Number(d.tiles[i].value) || 0) + n));
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="phead"><div><h1>My performance</h1><div className="sub">{me ? `${me}’s numbers. ` : ''}The top row updates on its own from Home Base and Follow Up Boss. Goals and notes are yours and save as you type.</div></div><div className="acts"><Sample live={live} /><span className="sub">{state}</span></div></div>
      <div className="stats">{auto.map(a => <div className="stat" key={a.label}><div className="n">{a.value}</div><div className="l">{a.label}</div>{a.sub && <div className="d flat">{a.sub}</div>}</div>)}</div>
      <section className="card">
        <div className="chead"><h2>Goals</h2><button className="sec mini" onClick={() => setD({ ...d, tiles: [...d.tiles, { id: 'g' + Date.now(), label: 'New goal', value: 0, goal: 10 }] })}>Add goal</button></div>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
          {d.tiles.map((x, i) => { const p = Math.min(100, Math.round(((Number(x.value) || 0) / (Number(x.goal) || 1)) * 100)); return (
            <div key={x.id} style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 16 }}>
              <input value={x.label} onChange={e => upd(i, 'label', e.target.value)} style={{ border: 0, padding: 0, fontWeight: 600, boxShadow: 'none', background: 'transparent' }} />
              <div className="row" style={{ margin: '10px 0 8px', gap: 6, alignItems: 'baseline' }}>
                <span style={{ font: '400 34px/1 "Gilda Display",serif' }}>{x.value || 0}</span><span className="sub">of</span>
                <input type="number" value={x.goal} onChange={e => upd(i, 'goal', +e.target.value)} style={{ width: 80, padding: '4px 8px' }} aria-label="Goal" />
                <span className="sub" style={{ marginLeft: 'auto' }}>{p}%</span>
              </div>
              <div className="bar"><i style={{ width: p + '%' }} /></div>
              <div className="row" style={{ marginTop: 12, gap: 6 }}>
                <button className="sec mini" onClick={() => bump(i, -1)} aria-label="Minus one">−1</button><button className="sec mini" onClick={() => bump(i, 1)} aria-label="Plus one">+1</button>
                <input type="number" value={x.value} onChange={e => upd(i, 'value', +e.target.value)} style={{ width: 80, padding: '4px 8px' }} aria-label="Current value" />
                <button className="ghost mini" style={{ marginLeft: 'auto' }} onClick={() => setD({ ...d, tiles: d.tiles.filter((_, j) => j !== i) })}>Remove</button>
              </div>
            </div>); })}
        </div>
      </section>
      <section className="card"><div className="chead"><h2>Weekly notes</h2><span className="sub">Wins, blockers, what to change next week</span></div>
        <textarea rows={8} value={d.notes} onChange={e => setD({ ...d, notes: e.target.value })} placeholder="This week…" /></section>
    </div>
  );
}
