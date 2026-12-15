import { NextResponse } from 'next/server';
import { refreshAll } from '../../../../lib/connections';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Vercel Cron backstop: syncs ad cards and refreshes every source (and its health) even when nobody has the hub open.
// Pages also refresh on their own while open, and data older than a few minutes is pulled again on load.
export async function GET() { return NextResponse.json(await refreshAll()); }
