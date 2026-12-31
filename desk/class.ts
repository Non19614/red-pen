// What the whole class got wrong, counted by student, so the teacher knows what to teach next.
import type { Submission } from './types.js';

export type Shared = { mistake: string; students: string[]; stillBroken: number; examples: { submission: string; finding: string; student: string; title: string }[] };

export function sharedMistakes(all: Submission[]): Shared[] {
  const by = new Map<string, Shared>();
  for (const s of all) for (const f of s.guest ? [] : s.findings.filter((x) => !x.notAProblem)) {
    if (!f.mistake) continue;
    const key = f.mistake.toLowerCase();
    const m = by.get(key) ?? { mistake: f.mistake, students: [], stillBroken: 0, examples: [] };
    if (!m.students.includes(s.student)) m.students.push(s.student);
    if (f.status !== 'fixed') m.stillBroken++;
    m.examples.push({ submission: s.id, finding: f.id, student: s.student, title: f.title });
    by.set(key, m);
  }
  return [...by.values()].sort((a, b) => b.students.length - a.students.length || b.examples.length - a.examples.length);
}
