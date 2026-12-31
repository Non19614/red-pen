// The test behind results/PASS-LESSON.md, with the real Pinecone, the real AI and the real Box. About 2 cents.
import { writeFileSync } from 'node:fs';
import * as box from './box.js';
import { lessonInWords, neighbours, plan, slips } from './lesson.js';
import { all } from './store.js';
import { withTalks } from './talk.js';

let bad = 0;
const say = (ok: boolean, t: string) => { if (!ok) bad++; console.log(`${ok ? 'PASS  ' : 'FAILED'}  ${t}`); };
const list = all().map(withTalks);
const open = slips(list);
const l = await plan(list, true);
if (!l) { console.log('FAILED  no lesson came back'); process.exit(1); }
const near = await neighbours(open);
say(l.read === open.length && near.size === open.length, `P1 ${open.length} slips are in the planner's own slice, and each was searched: ${near.size} searches`);
// The name of the mistake is not in what is stored or searched, so it can be used to check the search.
const twins = open.filter((s) => s.mistake && open.some((o) => o.student !== s.student && o.mistake?.toLowerCase() === s.mistake!.toLowerCase()));
const found = twins.filter((s) => near.get(s.id)!.some((id) => open.find((o) => o.id === id)?.mistake?.toLowerCase() === s.mistake!.toLowerCase()));
say(twins.length > 0 && found.length / twins.length >= 0.8, `P2 for ${found.length} of ${twins.length} slips whose mistake another student made too, the search found that student`);
for (const s of twins.filter((t) => !found.includes(t))) console.log(`        not found: ${s.student}, ${s.mistake}`);
const named = open.filter((s) => l.slips.includes(s.id));
say(l.students.length >= 2 && l.students.every((n) => named.some((s) => s.student === n)), `P3 the lesson is for ${l.students.join(', ')}, and each has an open slip about it`);
for (const s of named) console.log(`        ${s.student}: ${s.idea.slice(0, 150)}`);
say(l.usd <= 0.03, `P4 it cost $${l.usd.toFixed(4)}`);
const text = lessonInWords(l, process.env.TEACHER_NAME || 'Odun');
const id = await box.leaveLesson(text);
say(new TextDecoder().decode(await box.fetchFile(id)) === text, 'P5 "Next lesson.txt" is in Box');
console.log(`\n${text.split('\n').map((t) => `  | ${t}`).join('\n')}`);
if (!bad) writeFileSync('../lesson-on', 'every check in lesson-test.ts passed\n');
console.log(bad ? 'It stays switched off.' : 'It is switched on.');
