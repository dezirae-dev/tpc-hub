import { get } from '../../lib/store';
import { getLeads } from '../../lib/fub';
import { load } from '../../lib/homebase';
import { who, boardName, isMine } from '../../lib/user';
import Perf from './Perf';
export const dynamic = 'force-dynamic';
export const metadata = { title: 'My performance · TPC Hub' };

export default async function Page() {
  const me = await who();
  const [own, legacy, l, hb] = await Promise.all([get('performance:' + (me || 'shared'), null), me === 'Dezirae' ? get('performance', null) : null, getLeads(30), load()]);
  const now = Date.now(), wk = l.leads.filter(x => now - new Date(x.created) < 7 * 864e5), mine = boardName(me);
  const tasks = Object.entries(hb).filter(([k]) => /(^|\/)tasks$/.test(k) && (me === 'Jordana' || !k.startsWith('vault/'))).flatMap(([, d]) => Object.values(d)).filter(t => t.owner === mine);
  const weekAgo = now - 7 * 864e5, today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const auto = [
    { label: 'Tasks done this week', value: tasks.filter(t => t.done && (t.updated || 0) > weekAgo).length },
    { label: 'Open tasks', value: tasks.filter(t => !t.done).length, sub: `${tasks.filter(t => !t.done && t.due && t.due < today).length} late` },
    { label: 'Leads assigned to you, 7 days', value: wk.filter(x => isMine(x.assignedTo, me)).length, sub: `of ${wk.length} new` },
    { label: 'Leads not contacted after 1h', value: l.leads.filter(x => !x.lastActivity && now - new Date(x.created) > 36e5 && now - new Date(x.created) < 7 * 864e5).length, sub: 'team, last 7 days' },
  ];
  return <Perf me={me} initial={own || legacy} auto={auto} live={l.live} />;
}
