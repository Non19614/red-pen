// The only way student code is ever run: by asking the lab, another computer with no keys and almost no internet.
import type { Fake, Film, Opened, Step, Use } from './types.js';

const LAB = process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal';

async function ask<T>(path: string, body: unknown): Promise<T> {
  const raw = body instanceof Uint8Array;
  const send = () => fetch(LAB + path, {
    method: 'POST',
    headers: { 'content-type': raw ? 'application/gzip' : 'application/json' },
    body: raw ? (body as never) : JSON.stringify(body),
    signal: AbortSignal.timeout(900_000),
  });
  // The lab may be asleep or just coming back from being wiped: give it a moment and ask once more.
  const r = await send().catch(async () => {
    await new Promise((done) => setTimeout(done, 5000));
    return send().catch(() => { throw new Error('The lab did not answer. Please try again in a minute'); });
  });
  if (!r.ok) throw new Error(`The lab answered ${r.status}`);
  const j = (await r.json()) as T & { error?: string };
  if (j.error) throw new Error(`The lab could not do it: ${j.error}`);
  return j;
}
export const open = (tar: Uint8Array) => ask<Opened>('/project', tar);
export const use = (id: string, steps: Step[], seed = 1, fakes: Fake[] = [], film?: Film) => ask<Use>('/use', { id, steps, seed, fakes, film });
export async function clip(name: string): Promise<Uint8Array | undefined> {
  const r = await fetch(`${LAB}/clip/${name}`);
  return r.ok ? new Uint8Array(await r.arrayBuffer()) : undefined;
}
