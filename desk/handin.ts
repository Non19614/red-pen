// Handing in through Box: a student without GitHub puts a zip in their own folder. Red Pen finds it, marks it, and leaves a note there.
// Who may put files in a folder is decided in Box, by the teacher who shares it.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { saw } from './between.js';
import * as box from './box.js';
import { DATA, all, note, save, slug } from './store.js';
import { studentKey } from './access.js';
import { withTalks } from './talk.js';
import type { Submission } from './types.js';
import { zipFile } from './work.js';
import { refuse } from './zip.js';

const A_DAY = Number(process.env.HAND_INS_A_DAY ?? 10); // each one uses AI credit
const REFUSED = path.join(DATA, 'refused.json');
/** Switched on by handin-test.sh, and only after every check there has passed. */
export const isOn = () => process.env.HAND_IN === 'on' || existsSync('../box-on');

/** "Calculator (2).zip", "calculator-v2.zip" and "calculator final.zip" are all the same project. */
export function projectOf(name: string): string {
  let t = name.replace(/\.zip$/i, '').toLowerCase().replace(/[^\p{L}\p{N}()]+/gu, '-').replace(/^-+|-+$/g, '');
  for (let was = ''; was !== t;) { was = t; t = t.replace(/(?:-?\(\d+\)|-v?\d+|-(?:new|newest|final|fixed|fix|copy|main|master))$/, '').replace(/-+$/, ''); }
  return t.replace(/[()]/g, '').slice(0, 60) || 'project';
}
const TAKEN = path.join(DATA, 'hand-ins.json'); // kept on disk, so a restart does not start the day again
const today = (): number[] => (existsSync(TAKEN) ? (JSON.parse(readFileSync(TAKEN, 'utf8')) as number[]) : []).filter((t) => t > Date.now() - 86_400_000);
const room = (): boolean => today().length < A_DAY;
type Refused = Record<string, string>;
const refused = (): Refused => (existsSync(REFUSED) ? JSON.parse(readFileSync(REFUSED, 'utf8')) : {});

/** Looks once in every student's folder. Gives back the work that must be marked now. "only" is for the test. */
export async function lookInBox(only?: string): Promise<Submission[]> {
  const found: Submission[] = [];
  for (const folder of await box.studentFolders()) {
    if (only ? folder.name !== only : /^check /i.test(folder.name)) continue; // "check ..." folders belong to Red Pen's own tests
    const newest = new Map<string, box.Item>();
    for (const z of await box.zips(folder.id)) { const p = projectOf(z.name); if (!newest.has(p) || newest.get(p)!.at < z.at) newest.set(p, z); }
    for (const [project, z] of newest) {
      const old = all().find((s) => s.box?.folder === folder.id && s.box.project === project);
      if (old && (old.box!.sha === z.sha || old.state === 'waiting' || old.state === 'marking')) continue;
      if (refused()[z.id] === z.sha || !room()) continue;
      const zip = await box.fetchFile(z.id);
      if (createHash('sha1').update(zip).digest('hex') !== z.sha) continue; // changed while we were reading: next time
      const why = refuse(zip);
      if (why) {
        await box.leaveNote(folder.id, `About ${z.name}.txt`, `Hello,\n\nI could not open ${z.name}.\n${why}\n\nRed Pen`);
        mkdirSync(DATA, { recursive: true });
        writeFileSync(REFUSED, JSON.stringify({ ...refused(), [z.id]: z.sha }));
        console.log(`   [${folder.name}] ${z.name} was refused: ${why}`);
        continue;
      }
      // No name in "repo": it is also what Pinecone keeps.
      const s: Submission = old ?? { id: `${slug(folder.name) || 'student'}-${randomUUID().slice(0, 6)}`, student: folder.name, repo: `box-${folder.id}/${project}`, sha: z.sha, addedAt: new Date().toISOString(), state: 'waiting', findings: [], unfilmed: [], fakes: [], usd: 0, log: [] };
      s.box = { ...s.box, folder: folder.id, project, sha: z.sha };
      s.state = 'waiting';
      save(s);
      writeFileSync(zipFile(s.id, z.sha), zip);
      note(s, old ? 'A new zip came in through Box' : 'Came in through Box');
      writeFileSync(TAKEN, JSON.stringify([...today(), Date.now()]));
      found.push(s);
    }
  }
  return found;
}

const PAGE = process.env.PAGE_URL ?? '';
/** The one problem a student is asked to explain for this version: the first that is not fixed. Once they answered something, the teacher takes over. */
export function toExplain(s: Submission): string | undefined {
  if (!PAGE || !s.box || withTalks(s).findings.some((f) => f.talk)) return undefined;
  s = withTalks(s);
  const now = s.box!.asked?.sha === s.box!.sha ? s.findings.find((f) => !f.notAProblem && f.id === s.box!.asked!.finding) : undefined;
  return (now ?? s.findings.find((f) => f.status === 'broken' && f.question && !f.notAProblem))?.id;
}
/** What the student reads. No answer is given away. The question itself waits behind their own link. */
export function letter(raw: Submission, link?: string): string {
  const s = withTalks(raw); // with the teacher's own words
  const left = s.findings.filter((f) => f.status !== 'fixed' && !f.notAProblem);
  const fixed = s.findings.filter((f) => f.status === 'fixed');
  const lines = [`Hello ${s.student},`, ''];
  if (s.box?.opening?.words && s.box.opening.state === saw(s).state) lines.push(s.box.opening.words, '');
  if (!s.findings.length) lines.push(s.unfilmed.length ? 'I tried your project. I was not sure about something, so please ask your teacher.' : 'I tried your project and saw nothing wrong. That does not mean it is perfect, so keep testing it yourself.');
  if (fixed.length) lines.push(fixed.length === 1 ? 'Fixed since last time:' : `${fixed.length} things are fixed since last time:`, ...fixed.map((f) => `  ✓ ${f.expected}`), '');
  if (s.findings.length && !left.length && !fixed.length) lines.push('Your teacher looked at what I found. There is nothing you must change.');
  const missing = (s.asked ?? []).filter((a) => a.state === 'missing');
  if (missing.length) lines.push('Your teacher asked for this, and I could not find it:', ...missing.map((a) => `  - ${a.want}`), '');
  if (left.length) {
    lines.push(left.length === 1 ? 'One thing to look at:' : `${left.length} things to look at:`, '');
    left.forEach((f, i) => lines.push(`${i + 1}. ${f.title}${f.status === 'unsure' ? ' (this part changed, so I am not sure any more: ask your teacher)' : ''}`, `   What should happen: ${f.expected}`, `   Hint: ${f.hint}`, ...(f.teacherAdds ? [`   Your teacher says: ${f.teacherAdds.replace(/\s+/g, ' ')}`] : []), ''));
    if (link) lines.push('I also have one question about your own code. There is no grade. Open this, then say your answer out loud or type it:', link, '');
    lines.push('The clips next to this note show each one.', 'When you have changed something, zip your project again and put it in your folder, like the first time. I will do the same clicks again.', '', 'I am a computer program and I can be wrong. If you think I am, show your teacher.');
  }
  return `${lines.join('\n').trimEnd()}\n\nRed Pen\n`;
}
export async function answer(s: Submission): Promise<void> {
  if (!s.box) return;
  const ask = toExplain(s);
  try { s.box.note = await box.leaveNote(await box.projectFolder(s.student, s.repo.split('/')[1]), 'Note from Red Pen.txt', letter(s, ask && `${PAGE}/#talk/${s.id}/${ask}/${studentKey(s.id)}`), s.box.note); note(s, 'Left a note for the student in Box');
    if (ask && (s.box.asked?.finding !== ask || s.box.asked.sha !== s.box.sha)) { s.box.asked = { finding: ask, sha: s.box.sha }; note(s, 'Asked the student to explain one part of their code'); }
  }
  catch (e) { note(s, `Could not leave a note in Box: ${(e as Error).message}`); }
}
