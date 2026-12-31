// The check behind results/PASS-BOX.md: what Box allows through the connector. It makes its own folder and removes it. No AI credit of mine.
import { readFileSync } from 'node:fs';
import { call, connector } from './connectors.js';

const WORDS = ['arrow keys', 'walk through walls', 'before the game', 'countdown', 'reaches the end', 'restart button', 'second game']; // one from each of the 7 lines
const base = await connector('box');
if (!base) { console.log('FAILED  Box is not connected'); process.exit(1); }
const say = (ok: boolean, t: string) => console.log(`${ok ? 'PASS  ' : 'FAILED'}  ${t}`);
const why = (r: { status: number; json: unknown }) => `Box answered ${r.status} ${JSON.stringify(r.json).slice(0, 300)}`;
const made = await call('POST', `${base}/2.0/folders`, { name: `check of Red Pen ${Date.now()}`, parent: { id: '0' } });
const folder = made.json.id;
if (!folder) { console.log(`FAILED  no folder: ${why(made)}`); process.exit(1); }
try {
  const f = new FormData();
  f.append('attributes', JSON.stringify({ name: 'photo.jpg', parent: { id: folder } }));
  f.append('file', new Blob([readFileSync(process.argv[2]) as never], { type: 'image/jpeg' }), 'photo.jpg');
  const up = await call('POST', `${base}/upload/files/content`, f);
  const id = up.json.entries?.[0]?.id;
  if (!id) throw new Error(why(up));
  const items = [{ id, type: 'file' }];
  const prompt = 'Copy the whole assignment exactly as written, word for word. Put each requirement on its own line that starts with "- ". Add nothing.';
  let read = '';
  for (const [name, body] of [
    ['extract_structured', { items, fields: [{ key: 'assignment', type: 'string', description: 'The full text of the assignment', prompt }] }],
    ['extract', { items, prompt }],
    ['ask', { mode: 'single_item_qa', items, prompt }],
  ] as const) {
    const t = Date.now();
    const r = await call('POST', `${base}/2.0/ai/${name}`, body);
    const text = r.status < 300 ? String(r.json.answer?.assignment ?? (typeof r.json.answer === 'string' ? r.json.answer : JSON.stringify(r.json.answer ?? r.json))) : '';
    console.log(`        Box AI ${name}: ${text ? `answered in ${((Date.now() - t) / 1000).toFixed(1)} s` : why(r)}`);
    if (text) { console.log(text.split('\n').map((l) => `          | ${l}`).join('\n')); if (!read) read = text; }
  }
  const found = WORDS.filter((w) => read.toLowerCase().includes(w));
  const lines = read.split('\n').filter((l) => /^\s*-/.test(l)).length;
  say(found.length === WORDS.length && lines === 7, `X1 Box AI read the photo: ${found.length} of 7 things found, ${lines} lines`);

  const state = '2 problems to fix. Could not explain one of them yet.';
  const d = await call('PUT', `${base}/2.0/folders/${folder}`, { description: state });
  const back = await call('GET', `${base}/2.0/folders/${folder}?fields=description`);
  say(back.json.description === state, `X2 a state on the folder${back.json.description === state ? '' : `: ${why(d)}`}`);

  const m = await call('POST', `${base}/2.0/folders/${folder}/metadata/global/properties`, { state: 'needs me', to_fix: '2' });
  const got = await call('GET', `${base}/2.0/folders/${folder}/metadata/global/properties`);
  say(got.json.to_fix === '2', `X3 named values on the folder${got.json.to_fix === '2' ? '' : `: ${why(m)}`}`);
} catch (e) { console.log(`FAILED  ${(e as Error).message}`); } finally {
  const gone = await call('DELETE', `${base}/2.0/folders/${folder}?recursive=true`);
  console.log(gone.status < 300 ? 'OK      the check folder is gone' : `NOTE    please delete the folder "check of Red Pen" in Box yourself: ${why(gone)}`);
}
