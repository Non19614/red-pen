// The class register: one spreadsheet in the teacher's Box that works like a small database. Red Pen keeps it up to date, and the teacher can write back in it.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as box from './box.js';
import { isYes, keepSays, says, type Say } from './says.js';
import { readSheets, writeSheets } from './sheet.js';
import { DATA, all, note } from './store.js';
import { withTalks } from './talk.js';
import type { Finding, Submission } from './types.js';

export const NAME = 'Class register.xlsx';
const NO = 'Not a problem? Write yes';
const ADD = 'Add to the student’s note';
const REF = 'Red Pen’s number, leave this';
const HEAD = ['Student', 'Project', 'Problem', 'Now', 'Could they explain it?', NO, ADD, REF];
const NOW = { broken: 'Still broken', fixed: 'Fixed', unsure: 'Not sure, please look' } as const;
const TOLD = { explained: 'Yes', partly: 'Part of it', 'not yet': 'Not yet' } as const;
const ASKED = { works: 'Works', partly: 'Works, but not always', broken: 'Broken', missing: 'Could not find it', unsure: 'Not sure, please look' } as const;
const project = (s: Submission) => s.repo.split('/')[1].replace(/[-_]+/g, ' ');

/** `list` is the class with the teacher's own words already on it. */
export function rows(list: Submission[], words: Record<string, Say>): { problems: string[][]; asked: string[][] } {
  const own = list.filter((s) => !s.guest && s.tried !== undefined);
  return {
    problems: [HEAD, ...own.flatMap((s) => (s.findings.length ? s.findings.map((f) => { const ref = `${s.id}/${f.id}`; return [s.student, project(s), f.title, f.notAProblem ? 'You said it is not a problem' : NOW[f.status], f.talk ? TOLD[f.talk.level] : '', words[ref]?.no ?? '', words[ref]?.add ?? '', ref]; }) : [[s.student, project(s), s.unfilmed.length ? 'Saw something it could not film' : 'Nothing broke', '', '', '', '', '']]))],
    asked: [['Student', 'Project', 'What you asked for', 'Now'], ...own.flatMap((s) => (s.asked ?? []).map((a) => [s.student, project(s), a.want, a.said ? 'You said it is not a problem' : ASKED[a.state]]))],
  };
}
/** The teacher's words, found by the names of the columns, so moving, sorting or adding columns does no harm. Undefined when this is not the register any more. */
export function readBack(data: Uint8Array): Record<string, Say> | undefined {
  const flat = (t = '') => t.replace(/[’']/g, '').trim().toLowerCase();
  for (const sheet of readSheets(data)) for (const [y, head] of sheet.entries()) {
    const [no, add, ref] = [NO, ADD, REF].map((h) => head.findIndex((c) => flat(c) === flat(h)));
    if (no < 0 || add < 0 || ref < 0) continue;
    return Object.fromEntries(sheet.slice(y + 1).filter((r) => /^[\w-]+\/[\w-]+$/.test(r[ref]?.trim() ?? '')).map((r) => [r[ref].trim(), { no: (r[no] ?? '').trim().slice(0, 40), add: (r[add] ?? '').trim().slice(0, 600) }]));
  }
  return undefined;
}

type State = { sha?: string; wrote?: string; bad?: string; /** the teacher's words as they were in the file last time */ words?: Record<string, Say> };
const BOOK = path.join(DATA, 'register.json');
const state = (): State => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {});
const remember = (s: State) => { mkdirSync(DATA, { recursive: true }); writeFileSync(BOOK, JSON.stringify(s)); };

/** Takes over the teacher's words about one problem, from the page or from the file. Says if anything changed. */
export function take(s: Submission, f: Finding, w: Say): boolean {
  const now = says();
  const ref = `${s.id}/${f.id}`;
  const old = now[ref] ?? { no: '', add: '' };
  if (old.no === w.no && old.add === w.add) return false;
  keepSays({ ...now, [ref]: w });
  if (isYes(old.no) !== isYes(w.no)) note(s, `Teacher says: “${f.title}” ${isYes(w.no) ? 'is not a problem' : 'is a problem after all'}`);
  if (old.add !== w.add) note(s, w.add ? `Teacher adds to the note: ${w.add}` : 'Teacher took their words out of the note');
  return isYes(old.no) !== isYes(w.no) || old.add !== w.add;
}

let line: Promise<unknown> = Promise.resolve();
/** Reads what the teacher wrote, then writes what is new. One at a time. Gives back the projects whose words changed. */
export function sync(): Promise<string[]> {
  const next = line.then(once, once);
  line = next.catch(() => 0);
  return next;
}
async function once(): Promise<string[]> {
  const there = await box.inRoot(NAME);
  let st = state();
  const changed = new Set<string>();
  if (there && there.sha !== st.sha) {
    if (there.sha === st.bad) return []; // still the file it could not read
    let read: Record<string, Say> | undefined;
    try { read = readBack(await box.fetchFile(there.id)); } catch (e) { if (/Box answered/.test((e as Error).message)) throw e; }
    if (!read) { remember({ ...st, bad: there.sha }); console.log(`   Could not read "${NAME}". It is left alone until it can be read again.`); return []; }
    const known = new Map<string, { s: Submission; f: Finding }>(all().filter((s) => !s.guest).flatMap((s) => s.findings.map((f) => [`${s.id}/${f.id}`, { s, f }] as const)));
    for (const [ref, w] of Object.entries(read)) {
      const k = known.get(ref); // only problems it knows
      const last = st.words?.[ref] ?? { no: '', add: '' };
      if (!k || (last.no === w.no && last.add === w.add)) continue; // not touched in the file, so what was written on the page stays
      if (take(k.s, k.f, w)) changed.add(k.s.id);
    }
    st = { ...st, sha: there.sha, bad: undefined, words: read };
    remember(st);
  }
  const { problems, asked } = rows(all().map(withTalks), says());
  const wrote = createHash('sha256').update(JSON.stringify([problems, asked])).digest('hex');
  if (there && wrote === st.wrote) return [...changed]; // nothing new: leave the file alone, the teacher may have it open
  if (problems.length === 1) return [...changed];
  const file = writeSheets([{ name: 'Problems', widths: [14, 22, 52, 18, 16, 16, 44, 30], rows: problems, mine: [5, 6] }, { name: 'What you asked for', widths: [14, 26, 64, 24], rows: asked }]);
  const sha = await box.keepInRoot(NAME, file);
  remember({ sha, wrote, words: readBack(file) });
  return [...changed];
}
