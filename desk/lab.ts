// The only way student code is ever run: by asking the lab, another computer with no keys and almost no internet.
import type { Fake, Film, Opened, Step, Use } from './types.js';

const LAB = process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal';

/** Never keep a connection to the lab. After a wipe the old one is dead, and waiting for it to fail took half a minute. */
export const NEW = { connection: 'close' };
/** Is there an answer? A knock also wakes a sleeping lab. */
export const answers = (base: string) => fetch(`${base}/health`, { headers: NEW, signal: AbortSignal.timeout(4000) }).then((r) => r.ok, () => false);

async function ask<T>(base: string, path: string, body: unknown): Promise<T> {
  const raw = body instanceof Uint8Array;
  const send = () => fetch(base + path, {
    method: 'POST',
    headers: { ...NEW, 'content-type': raw ? 'application/gzip' : 'application/json' },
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
/** Has the lab run anything since it was last wiped? Until we know better, yes. */
export const state = { used: true };
/** A lab, at its private address. There is one, and for "before and after" also a copy of it. */
export const labAt = (base: string) => ({
  open: (tar: Uint8Array) => { if (base === LAB) state.used = true; return ask<Opened>(base, '/project', tar); },
  use: (id: string, steps: Step[], seed = 1, fakes: Fake[] = [], film?: Film) => { if (base === LAB) state.used = true; return ask<Use>(base, '/use', { id, steps, seed, fakes, film }); },
  clip: async (name: string): Promise<Uint8Array | undefined> => {
    const r = await fetch(`${base}/clip/${name}`, { headers: NEW });
    return r.ok ? new Uint8Array(await r.arrayBuffer()) : undefined;
  },
});
export type Lab = ReturnType<typeof labAt>;
export const mainLab = labAt(LAB);
export const { open, use, clip } = mainLab;
