import { NextResponse } from 'next/server';
import { refreshAll } from '../../../lib/connections';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// "Refresh" button: skip the caches and pull Meta, Follow Up Boss and GA4 again.
export async function POST() { return NextResponse.json(await refreshAll()); }
