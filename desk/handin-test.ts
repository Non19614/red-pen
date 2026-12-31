// The test behind results/PASS-HANDIN.md, H1 to H5: real Box, real lab, no AI. It uses its own notebook, so nothing appears on the page.
import { writeFileSync } from 'node:fs';
import * as box from './box.js';
import { call, connector } from './connectors.js';
import { answer, lookInBox } from './handin.js';
import * as lab from './lab.js';
import { cleanLab } from './reset.js';
import { load, save } from './store.js';
import type { Finding, Submission } from './types.js';
import { download } from './work.js';
import { pack } from './zip.js';

let failed = 0;
const say = (id: string, ok: boolean, text: string) => { if (!ok) failed++; console.log(`${ok ? 'OK  ' : 'FAIL'}  ${id} ${text}`); };
const page = (step: number) => `<!doctype html><title>Counter</title><h1>My counter</h1><button id="go">Add one</button><p id="out">0</p><script src="app.js"></script><!-- ${step} -->`;
const code = (step: number) => `let n = 0;\ndocument.getElementById('go').onclick = () => { n += ${step}; document.getElementById('out').textContent = n; };`;
const project = (step: number) => pack({ 'my-counter/index.html': page(step), 'my-counter/app.js': code(step) });
const press = async (s: Submission, sha: string) => { const o = await lab.open(await download(s, sha)); const u = await lab.use('handin', [{ do: 'click', css: '#go' }]); return { ok: o.ok && u.ok, shows: u.elements.find((e) => e.includes('id="out"'))?.split('> ')[1] ?? u.failed ?? o.log }; };

async function run(): Promise<void> {
  const b = await connector('box');
  if (!b) return say('H1', false, 'no Box connector');
  const name = `check hand in ${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}`;
  const top = await call('POST', `${b}/2.0/folders`, { name: 'Red Pen', parent: { id: '0' } });
  const mine = await call('POST', `${b}/2.0/folders`, { name, parent: { id: top.json.id ?? top.json.context_info.conflicts[0].id } });
  const put = async (file: string, data: Buffer) => { const f = new FormData(); f.append('attributes', JSON.stringify({ name: file, parent: { id: mine.json.id } })); f.append('file', new Blob([data as never]), file); const r = await call('POST', `${b}/upload/files/content`, f); if (r.status >= 300) throw new Error(`Box answered ${r.status}`); };

  await put('my counter.zip', project(2));
  const [first] = await lookInBox(name);
  say('H1', !!first && first.student === name, first ? `found: ${first.repo.split('/')[1]}, version ${first.sha.slice(0, 7)}` : 'the zip was not found');
  if (!first) return;
  await cleanLab();
  const old = first.sha;
  const one = await press(first, old);
  say('H2', one.ok && one.shows === '2', `opened in the lab; one press shows ${one.shows} (this version adds 2 by mistake)`);

  const note = (status: Finding['status']): Finding => ({ id: 'f1', title: 'One press shows 2 instead of 1', note: '', cause: '', hint: 'How much is added each time?', expected: 'One press shows 1', steps: [], seed: 1, status, looks: [] });
  Object.assign(first, { state: 'done', findings: [note('broken')] });
  await answer(first);
  save(first);
  const id = first.box!.note;
  await new Promise((r) => setTimeout(r, 1500)); // Box keeps times in whole seconds
  await put('my counter (2).zip', project(1));
  const found = await lookInBox(name);
  const second = found[0];
  say('H3', found.length === 1 && second.id === first.id && second.box!.sha !== old, found.length ? (second.id === first.id ? 'the second zip is a new version of the same project' : 'the second zip was taken for another project') : 'the second zip was not found');
  if (second && second.id === first.id) {
    const was = await press(second, old); const now = await press(second, second.box!.sha);
    say('H3', was.shows === '2' && now.shows === '1', `the old version still opens and shows ${was.shows}; the new one shows ${now.shows}`);
    second.findings = [note('fixed')];
    await answer(second);
    const text = id ? new TextDecoder().decode(await box.fetchFile(id)) : '';
    say('H4', !!id && second.box!.note === id && text.includes('✓ One press shows 1'), 'the second note is a new version of the same file, and it says what is fixed');
  }
  await put('photos.zip', pack({ 'photos/cat.txt': 'not a web page' }));
  const none = await lookInBox(name);
  const left = await call('GET', `${b}/2.0/folders/${mine.json.id}/items?fields=id,name`);
  say('H5', none.length === 0 && left.json.entries.some((e: { name: string }) => e.name === 'About photos.zip.txt') && load(first.id) !== undefined, 'a zip with no web page was refused, and a note says why');
  console.log(`\n      You can delete the folder "${name}" in Box.`);
}
await run().catch((e: Error) => say('--', false, `stopped: ${e.message}`));
await cleanLab().catch(() => 0);
if (!failed) { writeFileSync('../box-on', 'on\n'); console.log('\nALL PASSED. Handing in through Box is switched on.'); } else console.log('\nFAILED. Handing in through Box stays off.');
