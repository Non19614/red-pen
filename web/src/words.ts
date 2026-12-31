import type { Finding, Step, Submission } from '../../desk/types.js';

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const projectName = (s: Submission) => s.repo.split('/')[1].replace(/[-_]+/g, ' ');
/** A question as people read it, without the marks around code names. */
export const readable = (t: string) => t.replace(/`/g, '');
export const working = (s: Submission) => s.state === 'waiting' || s.state === 'marking';
export const toFix = (s: Submission) => s.findings.filter((f) => f.status !== 'fixed' && !f.notAProblem).length;

export function stateOf(s: Submission): { text: string; tone: '' | 'broken' | 'fixed' } {
  if (s.state === 'waiting') return { text: 'Waiting', tone: '' };
  if (s.state === 'marking') return { text: 'Working now', tone: '' };
  if (s.state === 'failed') return { text: 'Stopped', tone: 'broken' };
  const left = toFix(s);
  if (left) return { text: `${left} to fix`, tone: 'broken' };
  if (!s.findings.length && s.unfilmed.length) return { text: 'Please look', tone: '' };
  return { text: s.findings.some((f) => f.status === 'fixed') ? 'All fixed' : s.findings.length ? 'Nothing to fix' : 'Nothing broke', tone: 'fixed' };
}
export const noteForStudent = (f: Submission['findings'][number]) => `${f.title}\n\nWhat should happen: ${f.expected}\n\nHint: ${f.hint}${f.teacherAdds ? `\n\nYour teacher says: ${f.teacherAdds}` : ''}`;
/** Finds an old break in the notebook. Pinecone itself keeps no names. */
export function breakIn(all: Submission[], id: string): { s: Submission; f: Finding } | undefined {
  for (const s of all) { const f = s.findings.find((x) => x.id === id); if (f) return { s, f }; }
  return undefined;
}
/** The problem of another student that is really like this one. Pinecone always names a closest one, even when nothing is close, so in the class it counts only if each is the closest to the other, or if both were given the same mistake. Nobody in the class is compared with a visitor, so a visitor sees the closest one. */
export function likeIt(all: Submission[], s: Submission, f?: Finding): { s: Submission; f: Finding } | undefined {
  const x = f?.alike ? breakIn(all, f.alike) : undefined;
  const same = !!f?.mistake && f.mistake.toLowerCase() === x?.f.mistake?.toLowerCase();
  return x && (s.guest || x.f.alike === f!.id || same) ? x : undefined;
}
export const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** One step, as short as a key on a keyboard. */
export function stepWord(s: Step): string {
  if (s.do === 'click') return s.text ?? s.css ?? 'click';
  if (s.do === 'press') return s.value ?? 'key';
  if (s.do === 'type') return `type ${s.value ?? ''}`.trim();
  if (s.do === 'wait') return `wait ${(s.ms ?? 0) / 1000} s`;
  if (s.do === 'burst') return (s.keys ?? []).join(' ');
  return [s.do, s.value ?? s.path ?? s.text ?? ''].join(' ').trim();
}
