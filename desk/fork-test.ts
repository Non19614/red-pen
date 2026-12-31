// The small test behind results/PASS-FORK.md. It does not touch the page or the notebook. Only a copy called red-pen-twin is made and deleted.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { download } from './work.js';
import { load } from './store.js';
import type { Opened, Use } from './types.js';

const LAB = 'red-pen-lab';
const TWIN = 'red-pen-twin';
const at = (name: string) => (name === LAB ? process.env.LAB_URL : process.env.TWIN_URL) ?? `http://lab--${name}.sprite.internal`;
const say = (ok: boolean, text: string) => { console.log(`${ok ? 'OK  ' : 'FAIL'}  ${text}`); if (!ok) process.exitCode = 1; };
const seconds = (from: number) => `${((Date.now() - from) / 1000).toFixed(1)} s`;

/** Asks this Sprite's own control door. Fly checks the grant; there is no token. */
function control(sprite: string, action: 'fork' | 'destroy', body: object): Promise<{ status: number; text: string }> {
  return new Promise((done, fail) => {
    const data = JSON.stringify(body);
    http.request({ socketPath: process.env.API_SOCK ?? '/.sprite/api.sock', host: 'localhost', method: 'POST', path: `/v1/sprites/${sprite}/control/${action}`, headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, timeout: 120_000 },
      (r) => { let text = ''; r.on('data', (b) => { text += b; }).on('end', () => done({ status: r.statusCode ?? 0, text: text.replace(/\s+/g, ' ').slice(0, 400) })); })
      .on('error', fail).end(data);
  });
}
async function awake(name: string, limit: number): Promise<boolean> {
  for (const t = Date.now(); Date.now() - t < limit * 1000; await new Promise((r) => setTimeout(r, 1000))) if (await fetch(`${at(name)}/health`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false)) return true;
  return false;
}
async function post<T>(name: string, path: string, body: Uint8Array | object): Promise<T> {
  const raw = body instanceof Uint8Array;
  const r = await fetch(at(name) + path, { method: 'POST', headers: { 'content-type': raw ? 'application/gzip' : 'application/json' }, body: raw ? (body as never) : JSON.stringify(body), signal: AbortSignal.timeout(400_000) });
  return (await r.json()) as T;
}

if (process.argv[2] === 'copy') {
  const clean = readFileSync(process.env.CLEAN ?? '../clean-lab.txt', 'utf8').trim().split(' ').at(-1)!;
  const t = Date.now();
  await awake(LAB, 60);
  const made = await control(LAB, 'fork', { id: clean, new_sprite_name: TWIN });
  const ok = made.status < 300 && !/"error"/.test(made.text);
  say(ok, `F1 the desk copied the lab from ${clean} without a token (${made.status}, ${seconds(t)})${ok ? '' : `: ${made.text}`}`);
  if (!ok) process.exit(1);
  const up = await awake(TWIN, 90);
  say(up && Date.now() - t < 60_000, `F2 the copy answered ${seconds(t)} after it was asked for`);
  if (!up) process.exit(1);

  const s = load('student-1-ae7c13')!;
  const f = s.findings.find((x) => x.id === '8adadafe')!;
  const run = async (name: string, sha: string) => {
    const opened = await post<Opened>(name, '/project', await download(s, sha));
    const use = await post<Use>(name, '/use', { id: 'fork-test', steps: f.steps, seed: f.seed, fakes: [] });
    return { ok: opened.ok && use.ok, clock: use.text.match(/\d\d:\d\d/)?.[0] ?? 'no clock' };
  };
  const both = Date.now();
  const [before, after] = await Promise.all([run(LAB, f.looks[0].sha), run(TWIN, f.looks.at(-1)!.sha)]);
  say(before.ok && after.ok && before.clock.startsWith('00:') && after.clock.startsWith('24:'), `F4 at the same time, same clicks: before the fix ${before.clock}, after the fix ${after.clock} (${seconds(both)})`);
} else if (process.argv[2] === 'delete') {
  const gone = await control(TWIN, 'destroy', {});
  say(gone.status < 300, `F5 the desk deleted the copy (${gone.status})${gone.status < 300 ? '' : `: ${gone.text}`}`);
  say(await awake(LAB, 90), 'F5 the real lab still works');
}
