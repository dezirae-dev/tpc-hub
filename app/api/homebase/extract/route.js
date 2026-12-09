import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Pulls ideas out of meeting notes for the Ideas Inbox. Needs ANTHROPIC_API_KEY.
export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'not_configured' }, { status: 501 });
  const { prompt } = await req.json().catch(() => ({}));
  if (!prompt) return NextResponse.json({ error: 'empty' }, { status: 400 });
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: 4000, messages: [{ role: 'user', content: String(prompt).slice(0, 80000) }] }),
  });
  if (r.status === 429) return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  const j = await r.json().catch(() => ({}));
  const text = (j.content || []).map(c => c.text || '').join('');
  const m = text.match(/\[[\s\S]*\]/);
  try { return NextResponse.json({ items: m ? JSON.parse(m[0]) : [] }); } catch { return NextResponse.json({ items: [] }); }
}
