// Live numbers for the sidebar badges. Every source is cached, and any failure just hides the badge.
import { listPackages, listDecisions, withStatus } from './approvals';
import { listPosts } from './content';
import { getLeads, uncontacted } from './fub';
import { brokenCount } from './connections';
import { load } from './homebase';
import { boardName } from './user';

export async function navCounts(me) {
  const safe = p => p.catch(() => null);
  const [pk, dc, posts, leads, hb, broken] = await Promise.all([safe(listPackages()), safe(listDecisions()), safe(listPosts()), safe(getLeads(30)), safe(load()), safe(brokenCount())]);
  const now = Date.now(), today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const st = pk && dc ? withStatus(pk, dc) : [];
  const out = {
    approvals: me === 'Jordana' ? st.filter(p => p.status === 'pending').length : st.filter(p => p.status === 'changes').length,
    approvalsHot: me === 'Jordana',
    content: (posts || []).filter(p => p.status === (me === 'Jordana' ? 'pending' : 'changes')).length,
    leads: (leads?.leads || []).filter(l => uncontacted(l) && now - new Date(l.created) > 36e5 && now - new Date(l.created) < 3 * 864e5).length,
    homebase: 0,
    broken: broken || 0,
  };
  if (hb) {
    const mine = boardName(me);
    for (const [path, docs] of Object.entries(hb)) {
      if (!/(^|\/)tasks$/.test(path) || (path.startsWith('vault/') && me !== 'Jordana')) continue;
      for (const t of Object.values(docs)) if (!t.done && t.owner === mine && t.due && t.due <= today) out.homebase++;
    }
  }
  return out;
}
