// The caretaker: a small Sprite with one job. It can do three things to the lab, and it takes no orders about anything else.
// The desk reads strangers' words all day, so the desk holds no power over the lab. It may only knock here and ask for one of the three.
// No packages are installed and nothing in a request is read, so there is nothing to slip a name or a command into.
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { promisify } from 'node:util';

const LAB = 'red-pen-lab';
const TWIN = 'red-pen-twin';
const TOOL = process.env.SPRITE_ENV ?? 'sprite-env';
const PORT = Number(process.env.PORT ?? 8080);

/** The saved clean copy, such as v20. Only the owner's own computer writes this file. */
function clean(): string {
  const name = readFileSync(process.env.CLEAN_COPY ?? '/home/sprite/caretaker/clean.txt', 'utf8').trim();
  if (!/^v\d+$/.test(name)) throw new Error('There is no saved clean copy of the lab');
  return name;
}
type Reply = { status: number; text: string };
/** Asks this Sprite's own control door. Fly checks the grant; there is no token. */
function control(sprite: string, action: 'fork' | 'destroy', body: object): Promise<Reply> {
  return new Promise((done, fail) => {
    const data = JSON.stringify(body);
    http.request({
      socketPath: process.env.API_SOCK ?? '/.sprite/api.sock', host: 'localhost', method: 'POST', path: `/v1/sprites/${sprite}/control/${action}`,
      headers: { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, timeout: 120_000,
    }, (r) => {
      let text = '';
      r.on('data', (b) => { text += b; }).on('end', () => done({ status: r.statusCode ?? 502, text: text.slice(0, 300) }));
    }).on('timeout', function (this: http.ClientRequest) { this.destroy(new Error('Fly did not answer in time')); }).on('error', fail).end(data);
  });
}
const run = (...words: string[]) => promisify(execFile)(TOOL, ['sprite', ...words], { timeout: 180_000 });

const JOBS: Record<string, () => Promise<Reply>> = {
  // The clean copy clears the disk. The cold stop ends every program and clears the memory. Neither does both.
  '/wipe': async () => { await run('restore', LAB, clean()); await run('stop', LAB, '--cold'); return { status: 200, text: 'wiped' }; },
  '/copy': async () => { const r = await control(LAB, 'fork', { id: clean(), new_sprite_name: TWIN }); return r.status < 300 && r.text.includes('"error"') ? { ...r, status: 502 } : r; },
  '/delete-copy': () => control(TWIN, 'destroy', {}),
};

let last: Promise<unknown> = Promise.resolve();
http.createServer((q, s) => {
  const say = (r: Reply) => s.writeHead(r.status, { 'content-type': 'text/plain', connection: 'close' }).end(r.text);
  q.resume(); // whatever is sent along is thrown away unread
  if (q.method === 'GET' && q.url === '/health') return say({ status: 200, text: 'ready' });
  const job = q.method === 'POST' && Object.hasOwn(JOBS, q.url ?? '') ? JOBS[q.url!] : undefined;
  if (!job) return say({ status: 404, text: 'I can only wipe the lab, copy it, or delete the copy' });
  // One at a time: the lab must never be copied while it is being wiped.
  const mine = last.then(job).catch((e: Error): Reply => ({ status: 502, text: e.message.slice(0, 300) }));
  last = mine;
  mine.then((r) => { console.log(`${new Date().toISOString()} ${q.url} ${r.status}`); say(r); });
}).listen(PORT, () => console.log(`caretaker ready on ${PORT}`));
