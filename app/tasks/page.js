export const dynamic = 'force-dynamic';
export const metadata = { title: 'Home Base · TPC Hub' };
export default async function Page({ searchParams }) {
  const sp = await searchParams, open = String(sp?.open || '').replace(/[^\w-]/g, '');
  return <iframe src={'/homebase.html' + (open ? '#open:' + open : '')} title="Home Base" className="hbframe" />;
}
