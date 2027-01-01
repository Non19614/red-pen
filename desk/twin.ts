// The twin: a second lab, the same as the first. second-lab.sh makes it once. It sleeps until it is needed, and is wiped before and after each run,
// so this computer needs no permission to copy or delete anything. Without a second lab, the desk makes one for each run and deletes it, as it did before.
// Fly checks every one of these against a grant. There is no token on this computer.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import { answers } from './lab.js';

export const TWIN = 'red-pen-twin';
const LAB = 'red-pen-lab';
const CHECKPOINT = (process.env.LAB_RESET ?? '').split(' ').at(-1) ?? ''; // the clean copy of the lab, such as v20
export const TWIN_URL = process.env.TWIN_URL ?? `http://lab--${TWIN}.sprite.internal`;
const PAUSE = Number(process.env.TWIN_PAUSE ?? 5) * 1000;
/** The clean copy of the second lab, such as v1. Empty when there is none. */
function second(): string {
  try { return (process.env.TWIN_CLEAN ?? readFileSync(path.join(import.meta.dirname, '../second-lab.txt'), 'utf8')).trim(); } catch { return ''; }
}
let clean = false; // true while nothing has run in the second lab since its last wipe
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Asks this Sprite's own control door to do something to another Sprite. */
function control(sprite: string, action: 'fork' | 'destroy', body: object): Promise<{ status: number; text: string }> {
  return new Promise((done, fail) => {
    const data = JSON.stringify(body);
    http.request({
      socketPath: process.env.API_SOCK ?? '/.sprite/api.sock', host: 'localhost', method: 'POST', path: `/v1/sprites/${sprite}/control/${action}`,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, timeout: 120_000,
    }, (r) => {
      let text = '';
      r.on('data', (b) => { text += b; }).on('end', () => done({ status: r.statusCode ?? 0, text }));
    }).on('timeout', function (this: http.ClientRequest) { this.destroy(new Error('Fly did not answer in time')); }).on('error', fail).end(data);
  });
}
async function up(): Promise<boolean> {
  for (const from = Date.now(); Date.now() - from < 90_000; await pause(500)) if (await answers(TWIN_URL)) return true;
  return false;
}
/** Puts the second lab back to its clean copy, and stops it cold, so that nothing stays on its disk or in its memory. */
async function wipe(copy: string): Promise<void> {
  const run = (...words: string[]) => promisify(execFile)(process.env.SPRITE_ENV ?? 'sprite-env', ['sprite', ...words], { timeout: 180_000 });
  for (let i = 1; ; i++) {
    await up(); // a sleeping Sprite cannot be wiped
    try { await run('restore', TWIN, copy); await run('stop', TWIN, '--cold'); clean = true; return; } catch (e) {
      console.error(`Wiping the second lab failed, try ${i}: ${(e as Error).message}`);
      if (i === 4) throw new Error('The second lab could not be wiped clean, so nothing was run in it. Please try again in a minute');
      await pause(PAUSE);
    }
  }
}
/** Deletes the twin. The name is fixed here, so nothing else can ever be deleted. */
export async function removeTwin(): Promise<void> {
  const copy = second();
  if (copy) return wipe(copy).catch((e: Error) => console.error(e.message)); // the next run wipes it first if this did not work
  const r = await control(TWIN, 'destroy', {}).catch((e: Error) => ({ status: 0, text: e.message }));
  if (r.status >= 300 && r.status !== 404) console.error(`The twin was not deleted: ${r.status} ${r.text.slice(0, 300)}`);
}
/** Makes the twin and waits until it answers. Gives back how many seconds that took. */
export async function makeTwin(): Promise<number> {
  const copy = second();
  if (copy) {
    const from = Date.now();
    if (!clean) await wipe(copy);
    if (!(await up())) throw new Error('The second lab did not start. Please try again in a minute');
    clean = false;
    return Math.round((Date.now() - from) / 1000);
  }
  if (!CHECKPOINT) throw new Error('This Red Pen has no saved copy of the lab, so it cannot make a second one');
  await removeTwin(); // left over from a run that was cut off
  const start = Date.now();
  for (let i = 1; ; i++) {
    const r = await control(LAB, 'fork', { id: CHECKPOINT, new_sprite_name: TWIN });
    if (r.status < 300 && !r.text.includes('"error"')) break;
    console.error(`Copying the lab failed, try ${i}: ${r.status} ${r.text.slice(0, 300)}`);
    // A deleted Sprite takes a moment to be really gone, and Fly may be busy with the lab. A refusal will not change by waiting.
    if (i === 6 || r.status === 401 || r.status === 403) throw new Error('Fly could not make a second lab just now. Please try again in a minute');
    await pause(PAUSE);
  }
  if (await up()) return Math.round((Date.now() - start) / 1000);
  throw new Error('The second lab did not start. Please try again in a minute');
}
