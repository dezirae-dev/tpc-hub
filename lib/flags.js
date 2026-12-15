// Turns raw numbers into "what needs attention" flags, worst first.
import { uncontacted } from './fub';
const PROBLEM = /DISAPPROVED|WITH_ISSUES/;
export function buildFlags({ ads = [], leads = [], traffic = null, overdue = [], approvals = [], down = [] }) {
  const target = Number(process.env.CPL_TARGET || 60), f = [];
  const now = Date.now();
  // A broken connection hides problems, so it goes first.
  for (const d of down) f.push({ level: 'red', title: `${d.name} isn’t connected`, detail: `${d.feeds} ${d.stale ? `are from ${d.stale}` : 'are missing'} until it’s fixed.`, href: '/connections', action: 'How to fix' });
  for (const a of ads) {
    if (a.status && a.status !== 'ACTIVE') continue;
    if (a.spend >= 40 && !a.leads) f.push({ level: 'red', title: `${a.name}: $${a.spend.toFixed(0)} spent, no leads`, detail: 'Check the form, the creative and the audience.', href: '/sources', action: 'Check ad' });
    else if (a.cpl && a.cpl > target * 1.5) f.push({ level: 'red', title: `${a.name}: $${a.cpl.toFixed(0)} per lead`, detail: `Target is $${target}.`, href: '/sources', action: 'Check ad' });
    else if (a.cpl && a.cpl > target) f.push({ level: 'amber', title: `${a.name}: $${a.cpl.toFixed(0)} per lead`, detail: `Above the $${target} target.`, href: '/sources', action: 'Check ad' });
  }
  const bad = approvals.filter(p => PROBLEM.test(p.metaStatus || ''));
  if (bad.length) f.push({ level: 'red', title: `${bad.length} ad${bad.length > 1 ? 's' : ''} rejected or flagged by Meta`, detail: bad.slice(0, 3).map(p => p.title).join(', '), href: '/approvals?tab=live', action: 'See ads' });
  const stale = leads.filter(l => uncontacted(l) && now - new Date(l.created) > 36e5 && now - new Date(l.created) < 864e5 * 3);
  if (stale.length) f.push({ level: 'red', title: `${stale.length} new lead${stale.length > 1 ? 's' : ''} not contacted after 1+ hour`, detail: stale.slice(0, 3).map(l => l.name).join(', '), href: '/leads?filter=uncontacted', action: 'Call now' });
  const unassigned = leads.filter(l => !l.assignedTo && now - new Date(l.created) < 864e5 * 3);
  if (unassigned.length) f.push({ level: 'amber', title: `${unassigned.length} recent lead${unassigned.length > 1 ? 's' : ''} unassigned`, detail: '', href: '/leads?filter=unassigned', action: 'Assign' });
  const wk = (a, b) => leads.filter(l => { const t = now - new Date(l.created); return t >= a * 864e5 && t < b * 864e5; }).length;
  const thisW = wk(0, 7), lastW = wk(7, 14);
  if (lastW >= 4 && thisW < lastW * 0.7) f.push({ level: 'amber', title: `Leads down ${Math.round((1 - thisW / lastW) * 100)}% week over week`, detail: `${thisW} vs ${lastW}`, href: '/leads', action: 'See leads' });
  if (traffic?.days?.length && !traffic.missing) {
    const s = traffic.days.slice(-7).reduce((n, d) => n + d.sessions, 0);
    if (traffic.prev?.sessions && s < traffic.prev.sessions * 0.75) f.push({ level: 'amber', title: `Site traffic down ${Math.round((1 - s / traffic.prev.sessions) * 100)}% week over week`, detail: `${s} sessions vs ${traffic.prev.sessions} the week before (full days)`, href: '/traffic', action: 'See traffic' });
  }
  if (overdue.length) f.push({ level: 'amber', title: `${overdue.length} overdue task${overdue.length > 1 ? 's' : ''} in Home Base`, detail: overdue.slice(0, 3).map(t => `${t.title}${t.owner ? ' (' + t.owner + ')' : ''}`).join(' · '), href: '/tasks#tasks', action: 'Open tasks' });
  const waiting = approvals.filter(p => p.status === 'pending');
  if (waiting.length) f.push({ level: waiting.some(p => now - (p.submittedAt || now) > 864e5) ? 'amber' : 'info', title: `${waiting.length} ad${waiting.length > 1 ? 's' : ''} waiting for Jordana`, detail: waiting.map(p => p.title).join(', '), href: '/approvals', action: 'Review' });
  const rank = { red: 0, amber: 1, info: 2 };
  return f.sort((a, b) => rank[a.level] - rank[b.level]);
}
