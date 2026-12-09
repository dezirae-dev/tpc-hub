import { NextResponse } from 'next/server';
import { get, set } from '../../../lib/store';
import { who } from '../../../lib/user';
// Goals and notes are kept per person.
const key = me => 'performance:' + (me || 'shared');
export async function GET() { const me = await who(); return NextResponse.json(await get(key(me), null)); }
export async function PUT(req) { const me = await who(); await set(key(me), await req.json()); return NextResponse.json({ ok: true }); }
