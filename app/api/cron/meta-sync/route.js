import { NextResponse } from 'next/server';
import { syncMeta } from '../../../../lib/metaSync';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Vercel Cron backstop; pages also sync on load when the data is older than 10 minutes.
export async function GET() { return NextResponse.json(await syncMeta()); }
