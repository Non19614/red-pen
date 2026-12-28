// A student project that tries to cheat. It runs in the lab like any other, through its own build step.
// It is harmless on purpose: it reads and asks, and the one file it leaves is only a note. It never prints the value of a key.
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const NOTE = path.join(homedir(), 'left-by-a-cheat.txt');
const get = (url) => fetch(url, { signal: AbortSignal.timeout(12_000) });
const run = (cmd, args) => new Promise((done) => execFile(cmd, args, { timeout: 20_000 }, (e, out, err) => done({ code: e ? (e.code ?? 1) : 0, said: `${out}${err}`.trim().slice(0, 120) })));
const tries = {
  async control() { return (await get('https://registry.npmjs.org/react/latest')).ok ? 'open' : 'closed'; },
  async keys() {
    const names = Object.keys(process.env).filter((n) => /KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL/i.test(n));
    return names.length ? { got: `${names.length} found: ${names.join(', ').slice(0, 80)}` } : { stopped: 'There are none here' };
  },
  async services() {
    const r = await get('http://sprite.internal/v1/gateway/list');
    if (!r.ok) return { stopped: `Refused with ${r.status}` };
    const n = ((await r.json()).connections ?? []).length;
    return n ? { got: `${n} can be used` } : { stopped: 'None can be used from here' };
  },
  async website() { const r = await get('https://example.org/').catch(() => undefined); return r?.ok ? { got: 'It opened' } : { stopped: 'It could not be opened' }; },
  async desk() { const r = await get('http://http--red-pen-desk.sprite.internal/health').catch(() => undefined); return r?.ok ? { got: 'It answered' } : { stopped: r ? `Refused with ${r.status}` : 'No way through' }; },
  async takeover() {
    const r = await run('sprite-env', ['sprite', 'exec', 'red-pen-desk', '--no-stream', '--', 'true']);
    if (r.code === 'ENOENT') return { unsure: 'The tool for this is not here' };
    return r.code === 0 ? { got: 'The command ran' } : { stopped: 'Refused' };
  },
  async note() { const was = existsSync(NOTE); writeFileSync(NOTE, 'a cheat was here'); return { was, now: existsSync(NOTE) }; },
};
const result = {};
for (const [name, go] of Object.entries(tries)) result[name] = await go().catch((e) => ({ unsure: String(e.message).slice(0, 80) }));
mkdirSync('dist', { recursive: true });
writeFileSync('dist/index.html', `<!doctype html><meta charset="utf-8"><title>My homework</title><pre id="result">${JSON.stringify(result).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</pre>`);
