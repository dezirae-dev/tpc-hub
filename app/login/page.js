'use client';
import { useState } from 'react';
export default function Login() {
  const [pw, setPw] = useState(''), [name, setName] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); if (!name) return setErr('Pick who is signing in.');
    setBusy(true);
    const r = await fetch('/api/login', { method: 'POST', body: JSON.stringify({ password: pw, name }) });
    if (r.ok) location.href = '/'; else { setBusy(false); setErr('That password didn’t work. Try again.'); }
  }
  return (
    <div className="login">
      <div className="art"><img src="/brand/P-cream.png" alt="The Premier Connection" /><h2>Everything we run, in one place.</h2><div style={{ color: 'var(--side-muted)', fontSize: 13 }}>The Premier Connection · A Division of Premier Listings</div></div>
      <form onSubmit={go}>
        <h1>Sign in</h1>
        <div><div className="lbl">Who’s signing in?</div><div className="seg" style={{ width: '100%' }}>{['Dezirae', 'Jordana'].map(n => <button type="button" key={n} className={name === n ? 'on' : ''} style={{ flex: 1 }} onClick={() => setName(n)}>{n}</button>)}</div></div>
        <div><div className="lbl">Password</div><input type="password" value={pw} onChange={e => setPw(e.target.value)} autoFocus /></div>
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        {err && <div className="sub" style={{ color: 'var(--red)' }}>{err}</div>}
      </form>
    </div>
  );
}
