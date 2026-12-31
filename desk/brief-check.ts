// Puts a brief in the teacher's Box and shows what Red Pen reads there. No AI, no cost, except for a photo.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spent } from './ai.js';
import * as box from './box.js';
import { briefFor, pick } from './brief.js';
import { call, connector } from './connectors.js';
import { all } from './store.js';
import { wordsIn } from './words.js';

const base = await connector('box');
if (!base) { console.log('FAIL  Box is not connected'); process.exit(1); }
const folder = await box.askedFolder();
const put = async (name: string, data: Uint8Array | string): Promise<string> => {
  const f = new FormData();
  f.append('attributes', JSON.stringify({ name, parent: { id: folder } }));
  f.append('file', new Blob([data as never]), name);
  let r = await call('POST', `${base}/upload/files/content`, f);
  const there = r.json.context_info?.conflicts?.id;
  if (r.status === 409 && there) { const g = new FormData(); g.append('attributes', JSON.stringify({ name })); g.append('file', new Blob([data as never]), name); r = await call('POST', `${base}/upload/files/${there}/content`, g); }
  if (!r.json.entries?.[0]) throw new Error(`Box answered ${r.status}`);
  return r.json.entries[0].id;
};
const file = process.argv[2];
if (file) { await put(path.basename(file), readFileSync(file)); console.log(`OK    "${path.basename(file)}" is in Box, in "Red Pen / ${box.ASKED}"`); }
const paid = spent();
const briefs = await box.briefs();
for (const b of briefs) {
  const text = await box.fetchFile(b.id).then((d) => wordsIn(d, b.name)).catch((e: Error) => `FAIL ${e.message}`);
  console.log(`${text.startsWith('FAIL') ? 'FAIL ' : 'OK   '} ${b.name}: ${text.replace(/\s+/g, ' ').slice(0, 110)}`);
}
for (const p of new Set(all().map((s) => s.repo.split('/')[1]))) console.log(`      ${p}: ${pick(briefs, p)?.name ?? 'no brief'}`);
if (file) {
  const project = path.basename(file).replace(/\.[^.]+$/, '').replace(/ /g, '-');
  const chosen = pick(briefs, project)?.name;
  const read = await briefFor(project).catch((e: Error) => { console.log(`FAIL  ${e.message}`); return undefined; });
  console.log(read ? `OK    a project called ${project} would be checked against "${chosen}", ${read.text.split('\n').filter((l) => l.startsWith('- ')).length} lines that start with a dash` : 'FAIL  the brief was not used for its own name');
}
if (spent() > paid) console.log(`OK    reading the photo cost $${(spent() - paid).toFixed(4)}`);
