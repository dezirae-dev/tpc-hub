export const money = n => (n == null ? '–' : '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }));
export const ago = iso => {
  if (!iso) return '–';
  const m = Math.round((Date.now() - new Date(iso)) / 6e4);
  return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago';
};
export const pct = (a, b) => (b ? Math.round((a / b - 1) * 100) : null);
export const Sample = ({ live }) => (live ? null : <span className="badge sample" title="Add the API key in Vercel to see real numbers">Sample data</span>);
export const PageHead = ({ title, eyebrow, sub, children }) => (
  <div className="phead"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1>{sub && <div className="sub">{sub}</div>}</div>{children && <div className="acts">{children}</div>}</div>
);
export const Delta = ({ v, good = 'up', suffix = ' vs last week' }) => v == null ? null : <div className={'d ' + (v === 0 ? 'flat' : (v > 0) === (good === 'up') ? 'up' : 'dn')}>{v > 0 ? '+' : v < 0 ? '−' : ''}{Math.abs(v)}%{suffix}</div>;
export const Spark = ({ data }) => { const max = Math.max(1, ...data); return <div className="spark">{data.map((v, i) => <i key={i} style={{ height: (v / max) * 100 + '%' }} />)}</div>; };
export const Flag = ({ f }) => (
  <div className="li"><span className={'dot ' + f.level} /><div style={{ minWidth: 0 }}><div className="t">{f.title}</div>{f.detail && <div className="m">{f.detail}</div>}</div>{f.href && <a className="btn sec mini r" href={f.href}>{f.action || 'Open'}</a>}</div>
);
