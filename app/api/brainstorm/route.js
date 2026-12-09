import { NextResponse } from 'next/server';
import { who } from '../../../lib/user';
import { logActivity } from '../../../lib/activity';
import { get, set } from '../../../lib/store';
export const dynamic = 'force-dynamic';
const K = 'brainstorm:board';
export async function GET() { return NextResponse.json(await get(K, [])); }

function merge(notes, raw, me) {
  const i = notes.findIndex(x => x.id === raw.id);
  const n = { ...raw, at: Date.now() };
  if (i >= 0) { notes[i] = { ...notes[i], ...n, by: notes[i].by || n.by || me }; return false; }
  notes.push({ ...n, by: n.by || me }); return true;
}

export async function POST(req) {
  const b = await req.json();
  let notes = await get(K, []); const me = await who();
  if (b.op === 'upsert') {
    if (merge(notes, b.note, me) && !b.quiet) await logActivity(me, 'added a note to the brainstorm board');
  } else if (b.op === 'upsertMany') {
    let added = 0; for (const raw of b.notes || []) if (merge(notes, raw, me)) added++;
    if (b.log) await logActivity(me, b.log);
    else if (added && !b.quiet) await logActivity(me, 'added to the brainstorm board');
  } else if (b.op === 'delete') notes = notes.filter(x => x.id !== b.id);
  else if (b.op === 'patch') {
    let added = 0; for (const raw of b.upserts || []) if (merge(notes, raw, me)) added++;
    const ids = new Set(b.ids || []); if (ids.size) notes = notes.filter(x => !ids.has(x.id));
    if (b.log) await logActivity(me, b.log);
  }
  else if (b.op === 'deleteMany') { const ids = new Set(b.ids || []); notes = notes.filter(x => !ids.has(x.id)); }
  else if (b.op === 'clear') { notes = []; await logActivity(me, 'cleared the brainstorm board'); }
  await set(K, notes);
  return NextResponse.json(notes);
}
