// What the teacher wrote in the class register: this is not a problem, or something to add to the student's note. Kept beside the notebook, like the talks.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';
import type { Submission } from './types.js';

export type Say = { /** the teacher's own word in "Not a problem?" */ no: string; add: string };
const BOOK = path.join(DATA, 'teacher-says.json');
export const says = (): Record<string, Say> => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {});
export const keepSays = (s: Record<string, Say>): void => { mkdirSync(DATA, { recursive: true }); writeFileSync(BOOK, JSON.stringify(s, null, 1)); };
export const isYes = (t: string): boolean => /^(yes|y|true|1|x|✓|✔)[.!]?$/i.test(t.trim());

export function withSays(s: Submission): Submission {
  const t = says();
  const findings = s.findings.map((f) => { const w = t[`${s.id}/${f.id}`]; return w && (isYes(w.no) || w.add) ? { ...f, notAProblem: isYes(w.no) || undefined, teacherAdds: w.add || undefined } : f; });
  // The teacher decides what counts, so a line that only fails because of it is no longer a fault.
  const asked = s.asked?.map((a) => (a.finding && ['broken', 'partly'].includes(a.state) && findings.find((f) => f.id === a.finding)?.notAProblem ? { ...a, state: 'works' as const, said: true } : a));
  return { ...s, findings, asked };
}
/** Problems the teacher threw out. They are not tried on the next student either. */
export const thrownOut = (): Set<string> => new Set(Object.entries(says()).filter(([, w]) => isYes(w.no)).map(([k]) => k.split('/')[1]));
