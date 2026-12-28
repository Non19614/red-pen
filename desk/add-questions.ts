// One-off: writes "Ask them this" for problems found before Red Pen asked such questions. One small AI call for each student.
// Stops before it has spent MAX_USD. Safe to run again: it only fills what is missing.
import { JUDGE, ask, spent } from './ai.js';
import { download } from './github.js';
import * as lab from './lab.js';
import { QUESTION, RULES, numbered, project } from './prompts.js';
import { cleanLab } from './reset.js';
import { all, load, save } from './store.js';
import type { Question } from './types.js';

const MAX = Number(process.env.MAX_USD ?? 0.2);
const REWRITE = process.env.REWRITE; // the start of one problem's title: write that question again
const before = spent();
if (all().some((s) => s.state === 'marking' || s.state === 'waiting')) throw new Error('Red Pen is marking a project. Run this again when it is done.');

for (const s of all().reverse()) {
  const need = s.findings.filter((f) => (REWRITE ? f.title.startsWith(REWRITE) : !f.question));
  if (s.guest || s.state !== 'done' || !need.length) continue;
  const used = spent() - before;
  if (used > MAX - 0.04) { console.log(`Stopped at $${used.toFixed(2)}, to stay under $${MAX.toFixed(2)}. ${s.student} and the rest have none yet.`); break; }
  await cleanLab();
  const { files } = await lab.open(await download(s.repo, s.sha));
  const { value } = await ask<{ questions: ({ id: string } & Question)[] }>(JUDGE, RULES, [
    project(numbered(files)),
    { text: `For each problem below, write ${QUESTION}\nMake the questions different from each other. For a fixed problem, ask about the code as it is now.\n\n${need.map((f) => `PROBLEM ${f.id}\n${f.status}: ${f.title}\n${f.cause}`).join('\n\n')}\n\nJSON: {"questions":[{"id":"","ask":"","listenFor":""}]}` },
  ], 'low');
  const now = load(s.id)!; // read again, so nothing that changed meanwhile is lost
  for (const q of value.questions ?? []) {
    const f = now.findings.find((x) => x.id === q.id);
    if (f && need.some((n) => n.id === f.id) && q.ask && q.listenFor) f.question = { ask: q.ask, listenFor: q.listenFor };
  }
  save(now);
  console.log(`\n${s.student}, ${s.repo.split('/')[1]}`);
  for (const f of now.findings.filter((x) => need.some((n) => n.id === x.id))) console.log(`  ${f.title}\n    ASK: ${f.question?.ask ?? '(none)'}\n    LISTEN FOR: ${f.question?.listenFor ?? '-'}`);
}
await cleanLab();
console.log(`\nThis cost $${(spent() - before).toFixed(3)}. Spent in all: $${spent().toFixed(2)}`);
