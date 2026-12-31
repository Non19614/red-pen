// The register, with the real Box. Changes two cells in the file as a teacher would, waits for Red Pen to notice by itself, then puts everything back. No AI.
import * as box from './box.js';
import { NAME, readBack } from './register.js';
import { readSheets, writeSheets } from './sheet.js';
import { all, load } from './store.js';

const say = (ok: boolean, t: string) => { console.log(`${ok ? 'PASS  ' : 'FAILED'}  ${t}`); return ok; };
const get = async () => { const f = await box.inRoot(NAME); if (!f) throw new Error('There is no class register in Box'); return { id: f.id, data: await box.fetchFile(f.id) }; };
const s = all().find((x) => x.box?.note && !x.guest && x.findings.filter((f) => f.status === 'broken').length > 1);
if (!s) { console.log('FAILED  no student in Box has two problems left'); process.exit(1); }
const [one, two] = s.findings.filter((f) => f.status === 'broken');
const letter = async () => new TextDecoder().decode(await box.fetchFile(load(s.id)!.box!.note!));

const words = readBack((await get()).data) ?? {};
const want = all().filter((x) => !x.guest).flatMap((x) => x.findings.map((f) => `${x.id}/${f.id}`));
say(want.length > 0 && want.every((r) => r in words), `B1 the register in Box has ${want.filter((r) => r in words).length} of the ${want.length} problems on the page`);
if ([one, two].some((f) => { const w = words[`${s.id}/${f.id}`]; return w?.no || w?.add; })) { console.log('STOPPED  you already wrote something for this student. Take it out first.'); process.exit(1); }

const TEXT = 'Think about whose turn is next.';
/** Writes in the two yellow columns and saves the file in Box, as its next version. */
async function write(cells: Record<string, [string, string]>): Promise<void> {
  const { id, data } = await get();
  const [problems, asked = [['']]] = readSheets(data);
  const rows = problems.map((r) => { const c = cells[r[7]]; return c ? [...r.slice(0, 5), ...c, r[7]] : r; });
  await box.leaveNote('0', NAME, writeSheets([{ name: 'Problems', widths: [14, 22, 52, 18, 16, 16, 44, 30], rows, mine: [5, 6] }, { name: 'What you asked for', widths: [14, 26, 64, 24], rows: asked }]), id);
}
async function until(ok: (t: string) => boolean): Promise<number | undefined> {
  const from = Date.now();
  while (Date.now() - from < 600_000) { if (ok(await letter())) return Math.round((Date.now() - from) / 1000); await new Promise((r) => setTimeout(r, 10_000)); }
  return undefined;
}
console.log(`        Writing in the register about ${s.student}. Now Red Pen has to notice by itself: up to 5 minutes`);
await write({ [`${s.id}/${one.id}`]: ['', TEXT], [`${s.id}/${two.id}`]: ['yes', ''] });
const a = await until((t) => t.includes(`Your teacher says: ${TEXT}`) && t.includes(one.title) && !t.includes(two.title));
say(a !== undefined, a === undefined ? 'B2 the student’s note did not change in 10 minutes' : `B2 after ${a} s the student’s note in Box has the teacher's words, and the other problem is gone from it`);
console.log('        Taking both out again');
await write({ [`${s.id}/${one.id}`]: ['', ''], [`${s.id}/${two.id}`]: ['', ''] });
const b = await until((t) => !t.includes('Your teacher says') && t.includes(one.title) && t.includes(two.title));
say(b !== undefined, b === undefined ? 'B3 the note did not go back in 10 minutes' : `B3 after ${b} s the note is as it was`);
