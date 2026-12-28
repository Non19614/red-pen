import type { Submission } from '../../desk/types.js';

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const projectName = (s: Submission) => s.repo.split('/')[1].replace(/[-_]+/g, ' ');
export const working = (s: Submission) => s.state === 'waiting' || s.state === 'marking';
export const toFix = (s: Submission) => s.findings.filter((f) => f.status !== 'fixed').length;

export function stateOf(s: Submission): { text: string; tone: '' | 'broken' | 'fixed' } {
  if (s.state === 'waiting') return { text: 'Waiting', tone: '' };
  if (s.state === 'marking') return { text: 'Working now', tone: '' };
  if (s.state === 'failed') return { text: 'Stopped', tone: 'broken' };
  const left = toFix(s);
  if (left) return { text: `${left} to fix`, tone: 'broken' };
  if (!s.findings.length && s.unfilmed.length) return { text: 'Please look', tone: '' };
  return { text: s.findings.length ? 'All fixed' : 'Nothing broke', tone: 'fixed' };
}
export const noteForStudent = (f: Submission['findings'][number]) => `${f.title}\n\nWhat should happen: ${f.expected}\n\nHint: ${f.hint}`;
