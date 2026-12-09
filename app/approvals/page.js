import Approvals from './Approvals';
export const metadata = { title: 'Ad approvals · TPC Hub' };
export default async function Page({ searchParams }) { const sp = await searchParams; return <Approvals initialTab={sp?.tab} />; }
