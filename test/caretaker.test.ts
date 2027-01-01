// The caretaker itself, run as it runs on its Sprite, with stand-ins for Fly's tool and Fly's control door.
import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';
import { promisify } from 'node:util';

const ROOT = path.join(import.meta.dirname, '..');
const DIR = mkdtempSync(path.join(tmpdir(), 'caretaker-'));
const LOG = path.join(DIR, 'log.txt');
const SOCK = path.join(DIR, 'api.sock');
const AT = 'http://127.0.0.1:8196';
const clean = path.join(DIR, 'clean.txt');
const done = () => (existsSync(LOG) ? readFileSync(LOG, 'utf8').trim().split('\n') : []);
const post = async (what: string, body?: string) => { const r = await fetch(AT + what, { method: 'POST', body }); return { status: r.status, text: await r.text() }; };
let answer = { status: 200, text: '{}' };
const door = http.createServer((q, r) => { let b = ''; q.on('data', (d) => { b += d; }).on('end', () => { writeFileSync(LOG, `${q.url} ${b}\n`, { flag: 'a' }); r.writeHead(answer.status).end(answer.text); }); });
let care: ReturnType<typeof spawn>;

before(async () => {
  const tool = path.join(DIR, 'sprite-env');
  writeFileSync(tool, `#!/bin/bash\necho "start $*" >> ${LOG}; sleep 0.2; echo "end $*" >> ${LOG}; [ ! -e ${DIR}/refuse ]\n`); chmodSync(tool, 0o755);
  await new Promise<void>((go) => { door.listen(SOCK, go); });
  care = spawn(process.execPath, ['--experimental-strip-types', '--no-warnings', path.join(ROOT, 'caretaker/caretaker.ts')], { env: { PATH: process.env.PATH, PORT: '8196', SPRITE_ENV: tool, API_SOCK: SOCK, CLEAN_COPY: clean }, stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await fetch(`${AT}/health`).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 100));
});
after(() => { care.kill(); door.close(); });
beforeEach(() => { rmSync(LOG, { force: true }); rmSync(path.join(DIR, 'refuse'), { force: true }); writeFileSync(clean, 'v12\n'); answer = { status: 200, text: '{}' }; });

test('a wipe is the clean copy and then a cold stop', async () => {
  assert.equal((await post('/wipe')).status, 200);
  assert.deepEqual(done().filter((l) => l.startsWith('start')), ['start sprite restore red-pen-lab v12', 'start sprite stop red-pen-lab --cold']);
});
test('only the copy can ever be deleted, whatever is sent along', async () => {
  const evil = JSON.stringify({ name: 'red-pen-lab', sprite: 'red-pen-lab', id: 'v1' });
  assert.equal((await post('/delete-copy', evil)).status, 200);
  assert.deepEqual(done(), ['/v1/sprites/red-pen-twin/control/destroy {}']);
});
test('a copy is always of the clean lab, under one name', async () => {
  await post('/copy', '{"id":"v99","new_sprite_name":"mine"}');
  assert.deepEqual(done(), ['/v1/sprites/red-pen-lab/control/fork {"id":"v12","new_sprite_name":"red-pen-twin"}']);
});
test('it takes no other order', async () => {
  for (const what of ['/delete-lab', '/wipe?name=red-pen-desk', '/delete-copy/../red-pen-lab', '/constructor', '/__proto__', '/', '//wipe', '/WIPE', '/delete-copy%2F..']) assert.equal((await post(what)).status, 404, what);
  assert.equal((await fetch(`${AT}/wipe`)).status, 404, 'looking is not asking');
  assert.deepEqual(done(), []);
});
test('a wipe and a copy never run at the same time', async () => {
  await Promise.all([post('/wipe'), post('/copy')]);
  assert.match(done().at(-1)!, /control\/fork/);
  assert.equal(done().length, 5);
});
test('a failed wipe is never called clean, and the next one still works', async () => {
  writeFileSync(path.join(DIR, 'refuse'), '');
  assert.equal((await post('/wipe')).status, 502);
  assert.ok(!done().some((l) => l.includes('stop')), 'it does not go on after a failed restore');
  rmSync(path.join(DIR, 'refuse'));
  assert.equal((await post('/wipe')).status, 200);
});
test('without a real clean copy it does nothing', async () => {
  for (const name of ['', 'v1 --force', 'latest']) { writeFileSync(clean, name); assert.equal((await post('/wipe')).status, 502); assert.equal((await post('/copy')).status, 502); }
  assert.deepEqual(done(), []);
});
test("Fly's refusal is passed on, also when it hides in a 200", async () => {
  answer = { status: 403, text: 'no' }; assert.equal((await post('/copy')).status, 403);
  answer = { status: 200, text: '{"error":"x"}' }; assert.equal((await post('/copy')).status, 502);
});

// The desk, with a caretaker. It is given no command of its own, so anything that happens went through the caretaker.
const desk = async (code: string) => (await promisify(execFile)(process.execPath, ['--import', 'tsx', '-e', code], { cwd: path.join(ROOT, 'desk'), env: { PATH: process.env.PATH, CARE_URL: AT, LAB_URL: AT, TWIN_URL: AT, TWIN_PAUSE: '0.01', API_SOCK: '/nowhere', DATA_DIR: path.join(DIR, 'data') } })).stdout;
test('the desk asks the caretaker to wipe, and stops when it cannot', async () => {
  const wipe = "Promise.all([import('./reset.ts'),import('./lab.ts')]).then(async([r,l])=>{l.state.used=true;console.log('clean',await r.cleanLab().catch(e=>e.message),l.state.used)})";
  assert.match(await desk(wipe), /clean true false/);
  assert.equal(done().length, 4);
  writeFileSync(path.join(DIR, 'refuse'), '');
  assert.match(await desk(wipe), /clean The lab could not be wiped clean.* true/);
});
test('the desk asks the caretaker for the copy, and to delete it', async () => {
  await desk("import('./twin.ts').then(async(t)=>{await t.makeTwin();await t.removeTwin()})");
  assert.deepEqual(done().map((l) => l.split(' ')[0]), ['/v1/sprites/red-pen-twin/control/destroy', '/v1/sprites/red-pen-lab/control/fork', '/v1/sprites/red-pen-twin/control/destroy']);
});
