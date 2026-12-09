import { NextResponse } from 'next/server';
import { load } from '../../../../lib/homebase';
export const dynamic = 'force-dynamic';
// Token API: read Home Base (shared items only) for Claude and scheduled tasks.
export async function GET() { const s = await load(); return NextResponse.json(Object.fromEntries(Object.entries(s).filter(([k]) => !k.startsWith('vault/')))); }
