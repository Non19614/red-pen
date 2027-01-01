// The twin: a copy of the clean lab, made for one run and deleted afterwards. Fly checks two grants (sprite.fork and sprite.destroy).
// There is no token on this computer.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { answers } from './lab.js';

export const TWIN = 'red-pen-twin';
const LAB = 'red-pen-lab';
const CHECKPOINT = (process.env.LAB_RESET ?? '').split(' ').at(-1) ?? ''; // the clean copy of the lab, such as v20
export const TWIN_URL = process.env.TWIN_URL ?? `http://lab--${TWIN}.sprite.internal`;
const PAUSE = Number(process.env.TWIN_PAUSE ?? 5) * 1000;
/** The copy's own label. With it, the desk may delete the copy and never the lab. twin-label.sh writes it once Fly has passed its test. */
function label(): { labels?: string[] } {
  try {
    const name = (process.env.TWIN_LABEL ?? readFileSync(path.join(import.meta.dirname, '../twin-label.txt'), 'utf8')).trim();
    return name ? { labels: [name] } : {};
  } catch { return {}; }
}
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
/** Deletes the twin. The name is fixed here, so nothing else can ever be deleted. */
export async function removeTwin(): Promise<void> {
  const r = await control(TWIN, 'destroy', {}).catch((e: Error) => ({ status: 0, text: e.message }));
  if (r.status >= 300 && r.status !== 404) console.error(`The twin was not deleted: ${r.status} ${r.text.slice(0, 300)}`);
}
/** Makes the twin and waits until it answers. Gives back how many seconds that took. */
export async function makeTwin(): Promise<number> {
  if (!CHECKPOINT) throw new Error('This Red Pen has no saved copy of the lab, so it cannot make a second one');
  await removeTwin(); // left over from a run that was cut off
  const start = Date.now();
  for (let i = 1; ; i++) {
    const r = await control(LAB, 'fork', { id: CHECKPOINT, new_sprite_name: TWIN, ...label() });
    if (r.status < 300 && !r.text.includes('"error"')) break;
    console.error(`Copying the lab failed, try ${i}: ${r.status} ${r.text.slice(0, 300)}`);
    // A deleted Sprite takes a moment to be really gone, and Fly may be busy with the lab. A refusal will not change by waiting.
    if (i === 6 || r.status === 401 || r.status === 403) throw new Error('Fly could not make a second lab just now. Please try again in a minute');
    await pause(PAUSE);
  }
  for (const from = Date.now(); Date.now() - from < 90_000; await pause(500)) {
    if (await answers(TWIN_URL)) return Math.round((Date.now() - start) / 1000);
  }
  throw new Error('The second lab did not start. Please try again in a minute');
}
