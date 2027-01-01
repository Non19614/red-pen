// The test behind results/PASS-BETWEEN.md, in the real Box: the tester and the note-writer on a project that was handed in there.
// It asks the AI once for each project, about 1 cent. Nothing a student has is changed: their note is written again only after the next hand-in.
import { exchange, saw, work } from './between.js';
import { spent } from './ai.js';
import { all } from './store.js';

const list = all().filter((s) => s.box && !s.guest && s.state === 'done').slice(0, 2);
if (!list.length) { console.log('STOPPED: nobody handed in through Box yet'); process.exit(1); }
const before = spent();
let bad = 0;
const say = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? 'OK  ' : 'FAIL'}  ${what}`); };
for (const s of list) {
  const mine = saw(s);
  delete s.box!.opening; // as if it were new
  console.log(`\n${s.student}, ${mine.project}: ${mine.faults.filter((f) => f.now !== 'fixed').length} to fix, ${mine.faults.filter((f) => f.now === 'fixed').length} fixed`);
  const words = await work(s);
  const now = s.box!.opening;
  if (!now) { console.log('      nothing to put first here, so the note-writer was not asked'); continue; }
  const e = await exchange([s]);
  say(!!e, 'B1 all three files are in Box and can be read back');
  say(!!words || !!now.refused, `B2 the tester gave its answer: ${now.refused ? `refused, ${now.refused}` : 'good'}`);
  console.log(`      the note-writer wrote: ${e?.draft}`);
}
console.log(`\nIt cost $${(spent() - before).toFixed(4)}. ${bad ? 'FAILED' : 'Finished'}.`);
process.exit(bad ? 1 : 0);
