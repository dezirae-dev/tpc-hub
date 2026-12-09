import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
// Pulls ideas out of meeting notes for the Ideas Inbox. Needs ANTHROPIC_API_KEY.
export async function POST(req) {
  if (!process.env.ANTHROPIC_API_KEY) return NextResponse.json({ error: 'not_configured', message: 'ANTHROPIC_API_KEY is not set.' }, { status: 501 });
  const { prompt } = await req.json().catch(() => ({}));
  if (!prompt) return NextResponse.json({ error: 'empty', message: 'Paste notes first.' }, { status: 400 });
  const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5';
  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY.trim(), 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model, max_tokens: 4000, messages: [{ role: 'user', content: String(prompt).slice(0, 80000) }] }),
    });
  } catch (e) {
    console.error('[extract] network error', e?.message);
    return NextResponse.json({ error: 'network', message: 'Could not reach Anthropic. Try again.' }, { status: 502 });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j?.error?.message || `HTTP ${r.status}`;
    console.error('[extract] anthropic error', r.status, j?.error?.type, m);
    return NextResponse.json({ error: r.status === 429 ? 'rate_limited' : 'api_error', message: `Anthropic said: ${m}` }, { status: r.status === 429 ? 429 : 502 });
  }
  const text = (j.content || []).map(c => c.text || '').join('');
  const m = text.match(/\[[\s\S]*\]/);
  try { return NextResponse.json({ items: m ? JSON.parse(m[0]) : [] }); }
  catch { console.error('[extract] could not parse', text.slice(0, 300)); return NextResponse.json({ items: [] }); }
}
