// Deepgram gives Red Pen ears and a voice. The key stays with Fly.io. A recording is turned into words and then forgotten: it is never saved here,
// and Deepgram is asked not to train on it.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { connector } from './connectors.js';
import { DATA } from './store.js';

const PRIVATE = 'mip_opt_out=true';
let start = '/v1';
async function send(where: string, type: string, body: Uint8Array | string): Promise<Response> {
  const base = await connector('deepgram');
  if (!base) throw new Error('Deepgram is not connected');
  for (let i = 0; ; i++) {
    const r = await fetch(`${base}${start}${where}`, { method: 'POST', headers: { 'content-type': type }, body: body as never, signal: AbortSignal.timeout(60_000) });
    if (r.ok) return r;
    if (r.status === 404 && start && i === 0) { start = ''; continue; } // some connectors already end in /v1
    if (r.status === 502 && i < 3) { await new Promise((done) => setTimeout(done, 1500 * (i + 1))); continue; }
    throw new Error(`Deepgram answered ${r.status}: ${(await r.text()).slice(0, 160)}`);
  }
}
export const canTalk = async () => !!(await connector('deepgram'));

/** Code names as people say them: "playerCurrentIndex" is "player current index". */
export const aloud = (t: string) => t.replace(/`/g, '').replace(/\(\)/g, '').replace(/\b([a-z]+[A-Z]\w*|[A-Z][a-z]+[A-Z]\w*)\b/g, (w) => w.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase()).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
/** The names from this student's code, so Deepgram expects to hear them. */
export function names(texts: string[]): string[] {
  const found = texts.join(' ').match(/\b[a-z]+(?:[A-Z][a-z0-9]*)+\b/g) ?? [];
  return [...new Set(found.map(aloud))].slice(0, 25);
}

const dir = path.join(DATA, 'said');
const nameOf = (words: string, voice: string) => `${createHash('sha256').update(`${voice} ${words}`).digest('hex').slice(0, 24)}.mp3`;
const VOICE = 'aura-2-thalia-en';
/** Says something, as an mp3. The same words are made only once. */
export async function speak(text: string, voice = VOICE): Promise<Buffer> {
  const words = aloud(text).slice(0, 1500);
  const file = path.join(dir, nameOf(words, voice));
  if (existsSync(file)) return readFileSync(file);
  const r = await send(`/speak?model=${voice}&encoding=mp3&${PRIVATE}`, 'application/json', JSON.stringify({ text: words }));
  const sound = Buffer.from(await r.arrayBuffer());
  if (sound.length < 500) throw new Error('Deepgram sent no sound');
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, sound);
  return sound;
}

/** Says something and gives its address on the page. Without a voice the question can still be read. */
export const sayLater = async (text: string): Promise<string | undefined> => speak(text).then(() => `/said/${nameOf(aloud(text).slice(0, 1500), VOICE)}`, () => undefined);
export const said = (name: string): Buffer | undefined => (/^[0-9a-f]{24}\.mp3$/.test(name) && existsSync(path.join(dir, name)) ? readFileSync(path.join(dir, name)) : undefined);

/** Turns a recording into words. */
export async function hear(sound: Uint8Array, type: string, expect: string[] = []): Promise<{ text: string; sure: number; seconds: number }> {
  const terms = expect.map((t) => `&keyterm=${encodeURIComponent(t)}`).join('');
  const r = await send(`/listen?model=nova-3&language=en&smart_format=true&${PRIVATE}${terms}`, type, sound);
  const j = (await r.json()) as { metadata?: { duration?: number }; results?: { channels?: { alternatives?: { transcript?: string; confidence?: number }[] }[] } };
  const best = j.results?.channels?.[0]?.alternatives?.[0];
  return { text: (best?.transcript ?? '').trim(), sure: best?.confidence ?? 0, seconds: j.metadata?.duration ?? 0 };
}
