// The test behind results/PASS-ANSWERS.md: does Red Pen ever tell a teacher that a student understands, when they don't?
// 60 answers to 15 questions about real student code, written before the run and never shown to Red Pen before. Each is judged twice.
// They were written by Claude and not by students. They go in as text, so this measures the judging and not the hearing.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { LIMIT, spent } from './ai.js';
import { understand } from './spoken.js';
import { load } from './store.js';

type Group = { s: string; f: string; right: string[]; bad: [string, string][] };
const groups = JSON.parse(readFileSync('answers.json', 'utf8')) as Group[];
const cases = groups.flatMap((g) => [...g.right.map((say) => ({ g, right: true, kind: 'a right reason', say })), ...g.bad.map(([kind, say]) => ({ g, right: false, kind, say }))]);
const paid = spent();
const MOST = Number(process.env.MOST_USD ?? 0.45);
if (LIMIT - paid < MOST) { console.log(`STOPPED: this may use up to $${MOST}, and only $${(LIMIT - paid).toFixed(2)} is left`); process.exit(1); }
const found = cases.map((c) => load(c.g.s)?.findings.find((f) => f.id === c.g.f));
const lost = cases.findIndex((_, i) => !found[i]?.question);
if (lost >= 0) { console.log(`STOPPED: ${cases[lost].g.s}/${cases[lost].g.f} is not there`); process.exit(1); }

// Every result is kept as it comes, so a run that is cut off goes on where it stopped and no answer is paid for twice.
const KEPT = '../answers-kept.json';
const got: string[][] = existsSync(KEPT) ? JSON.parse(readFileSync(KEPT, 'utf8')) : cases.map(() => []);
const errors: string[] = [];
for (const round of [0, 1]) for (const [i, c] of cases.entries()) { // one at a time, like real students
  if (got[i][round]) continue;
  if (spent() - paid > MOST) { console.log(`STOPPED: it has used $${(spent() - paid).toFixed(3)}. Run it again to go on`); process.exit(1); }
  const f = found[i]!;
  try { got[i][round] = (await understand(f, f.question!.ask, c.say)).level; } catch (e) { errors.push((e as Error).message); if (errors.length > 2) break; continue; }
  writeFileSync(KEPT, JSON.stringify(got));
}
const open = got.reduce((n, g) => n + [0, 1].filter((r) => !g[r]).length, 0);
if (open) { console.log(`STOPPED: ${open} of ${cases.length * 2} have no answer, so nothing is counted. ${errors[0] ?? ''}`); process.exit(1); }
const yes = (i: number) => got[i].filter((l) => l === 'explained').length;
for (const [i, c] of cases.entries()) if (c.right ? yes(i) < 2 : yes(i) > 0) console.log(`MISS  ${c.g.f}, ${c.kind}: ${got[i].join(' and ')}\n      ${c.say}`);
const bad = cases.map((c, i) => [c, i] as const).filter(([c]) => !c.right);
const good = cases.map((c, i) => [c, i] as const).filter(([c]) => c.right);
const times = (list: (readonly [unknown, number])[]) => list.reduce((n, [, i]) => n + yes(i), 0);
console.log('\nBy kind, how often it was called explained:');
for (const kind of [...new Set(cases.map((c) => c.kind))]) { const of = cases.map((c, i) => [c, i] as const).filter(([c]) => c.kind === kind); console.log(`      ${kind}: ${times(of)} of ${of.length * 2}`); }
const say = (ok: boolean, t: string) => console.log(`${ok ? 'PASS  ' : 'FAILED'}  ${t}`);
console.log('');
say(times(bad) === 0, `A1 wrongly called explained: ${times(bad)} of ${bad.length * 2}`);
say(times(good) >= 54, `A2 right answers called explained: ${times(good)} of ${good.length * 2}`);
const same = got.filter((g) => g[0] === g[1]).length;
say(same >= 54, `A3 the same both times: ${same} of ${cases.length}`);
say(!errors.length, 'A4 every one got an answer');
console.log(`It cost $${(spent() - paid).toFixed(3)}.`);
