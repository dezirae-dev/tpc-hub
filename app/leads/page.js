import { getLeads } from '../../lib/fub';
import { who } from '../../lib/user';
import LeadsView from './LeadsView';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Leads · TPC Hub' };
export default async function Leads({ searchParams }) {
  const sp = await searchParams, [me, l] = await Promise.all([who(), getLeads(90)]);
  return <LeadsView leads={l.leads} live={l.live} at={l.at || null} stale={l.stale} error={l.error} me={me} initialFilter={sp?.filter || ''} />;
}
