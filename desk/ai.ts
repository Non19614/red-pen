// Talks to the AI model through OpenRouter, using Fly.io's gateway. No key is ever on this computer.
// Counts what every call costs and stops at the limit, even across restarts.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
export const PLAN = process.env.PLAN_MODEL ?? 'anthropic/claude-sonnet-5.6'; export const JUDGE = process.env.JUDGE_MODEL ?? 'anthropic/claude-sonnet-5.6';
export const LIMIT = Number(process.env.LIMIT_USD ?? 5); const BOOK = process.env.SPENT_FILE ?? '../spent.json';
export type Part = { text: string } | { inline_data: { mime_type: string; data: string } };
type Conn = { provider?: string; display_name?: string; gateway_base_url?: string }; let chat = ''; export const calls: Record<string, number> = {};
export const spent = () => (existsSync(BOOK) ? (JSON.parse(readFileSync(BOOK, 'utf8')) as { usd: number }).usd : 0);
const pay = (usd: number) => writeFileSync(BOOK, JSON.stringify({ usd: spent() + usd }));
export class Stop extends Error {}
export async function gateway(): Promise<string> {
  if (chat) return chat; let base = process.env.AI_BASE;
  if (!base) { const r = await fetch('http://sprite.internal/v1/gateway/list'); if (!r.ok) throw new Error(`gateway list answered ${r.status}`); const { connections = [] } = (await r.json()) as { connections?: Conn[] }; base = connections.find((c) => /openrouter/i.test(`${c.provider} ${c.display_name}`))?.gateway_base_url; }
  if (!base) throw new Stop('This Sprite cannot use OpenRouter yet. Add the connector and limit it to names starting with red-pen-desk.'); base = base.replace(/\/$/, ''); const seen: string[] = [];
  for (const p of ['', '/v1', '/api/v1']) { const r = await fetch(`${base}${p}/models`); const t = await r.text(); if (r.ok && t.trimStart().startsWith('{') && t.includes('"data"')) { chat = `${base}${p}/chat/completions`; return chat; } seen.push(`${p || '/'}: ${r.status}`); }
  throw new Stop(`OpenRouter's address was not found (${seen.join(', ')})`);
}
const pause = (s: number) => new Promise((r) => setTimeout(r, s * 1000));
type Chunk = { error?: { message?: string; code?: number }; choices?: { delta?: { content?: string } }[]; usage?: { cost?: number; prompt_tokens?: number; completion_tokens?: number } };
/** Reads the streamed answer. Streaming keeps slow, careful answers from being cut off on the way. */
async function read(r: Response): Promise<{ text: string; usd: number }> {
  let buf = ''; let text = ''; let usd: number | undefined; const d = new TextDecoder(); let bad = '';
  const line = (l: string) => { if (!l.startsWith('data:') || l.includes('[DONE]')) return; const c = JSON.parse(l.slice(5)) as Chunk; if (c.error) bad = c.error.message ?? 'unknown'; text += c.choices?.[0]?.delta?.content ?? ''; if (c.usage) usd = c.usage.cost ?? ((c.usage.prompt_tokens ?? 0) * 2 + (c.usage.completion_tokens ?? 0) * 10) / 1e6; };
  try { for await (const b of r.body as unknown as AsyncIterable<Uint8Array>) { buf += d.decode(b, { stream: true }); const ls = buf.split('\n'); buf = ls.pop() ?? ''; ls.forEach(line); } if (buf) line(buf); } catch (e) { bad = String(e).slice(0, 150); }
  pay(usd ?? 0.25); if (bad) throw new Error(`the answer broke off: ${bad}`); return { text, usd: usd ?? 0.25 }; // no price given: count a high guess
}
export async function ask<T>(model: string, system: string, parts: Part[], effort: 'low' | 'medium' = 'medium', /** OpenRouter sets this much aside while it answers, so a short answer should not ask for room for a long one */ room = 24_000): Promise<{ value: T; model: string; usd: number }> {
  const url = await gateway(); let why = '';
  const content = parts.map((p) => ('text' in p ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: `data:${p.inline_data.mime_type};base64,${p.inline_data.data}` } }));
  for (let i = 1; i <= 4; i++) {
    if (spent() >= LIMIT) throw new Stop(`Spending limit reached: $${spent().toFixed(2)} of $${LIMIT}.`); calls[model] = (calls[model] ?? 0) + 1;
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(600_000), body: JSON.stringify({ model, stream: true, usage: { include: true }, max_tokens: room, reasoning: { effort }, messages: [{ role: 'system', content: system }, { role: 'user', content }] }) });
      if (!r.ok) { const t = (await r.text()).replace(/\s+/g, ' ').slice(0, 300); if ([400, 401, 402, 403, 404].includes(r.status)) throw new Stop(`OpenRouter answered ${r.status}: ${t}`); throw new Error(`${r.status} ${t}`); }
      const a = await read(r); const j = a.text.slice(a.text.indexOf('{'), a.text.lastIndexOf('}') + 1); try { return { value: JSON.parse(j) as T, model, usd: a.usd }; } catch { throw new Error(`the answer was not JSON: ${a.text.slice(0, 120)}`); }
    } catch (e) { if (e instanceof Stop) throw e; why = (e as Error).message; await pause(5 * i); }
  }
  throw new Error(`No usable answer after 4 tries. Last reason: ${why}`);
}
