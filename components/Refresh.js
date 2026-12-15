'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ago } from './Bits';

// "Updated 3m ago · Refresh". at = when the oldest number on the page was pulled from its source.
export default function Refresh({ at, stale }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(t); }, []);
  async function go() {
    setBusy(true);
    try { await fetch('/api/refresh', { method: 'POST' }); } catch {}
    router.refresh(); window.dispatchEvent(new Event('hub:refresh'));
    setTimeout(() => setBusy(false), 600);
  }
  return (
    <span className="fresh" title="Numbers refresh on their own every 5 minutes while this page is open">
      {at ? <span className={stale ? 'dn' : 'faint'}>{stale ? 'Last good data ' : 'Updated '}{ago(at)}</span> : null}
      <button className="btn sec mini" onClick={go} disabled={busy}>{busy ? 'Refreshing…' : 'Refresh'}</button>
    </span>
  );
}
