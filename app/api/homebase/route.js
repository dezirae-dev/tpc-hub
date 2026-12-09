import { NextResponse } from 'next/server';
import { who } from '../../../lib/user';
import { logActivity } from '../../../lib/activity';
import { load, save, visibleTo, validPath, OWNER } from '../../../lib/homebase';
export const dynamic = 'force-dynamic';

export async function GET() {
  const me = await who();
  return NextResponse.json({ me, owner: OWNER, ai: !!process.env.ANTHROPIC_API_KEY, store: visibleTo(await load(), me) });
}
export async function POST(req) {
  const me = await who(), b = await req.json().catch(() => ({}));
  if (!validPath(b.path, b.id)) return new NextResponse('bad path', { status: 400 });
  if ((b.path.startsWith('vault/') || (b.path === 'config' && b.id === 'access')) && me !== OWNER) return new NextResponse('forbidden', { status: 403 });
  const s = await load(), col = (s[b.path] ||= {}), prev = col[b.id];
  if (b.op === 'delete') delete col[b.id];
  else if (b.op === 'set' && b.data && typeof b.data === 'object') col[b.id] = b.data;
  else return new NextResponse('bad op', { status: 400 });
  await save(s);
  const kind = b.path.split('/').pop(), t = String(b.data?.title || prev?.title || '').slice(0, 60);
  if (b.op === 'set' && !prev && kind === 'projects') await logActivity(me, 'added project to Home Base: ' + t);
  if (b.op === 'set' && kind === 'tasks' && b.data.done && prev && !prev.done) await logActivity(me, 'completed task: ' + t);
  if (b.op === 'set' && !prev && kind === 'ideas') await logActivity(me, 'added idea to Home Base: ' + t);
  return NextResponse.json({ ok: true });
}
