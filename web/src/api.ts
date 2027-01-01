import type { Shared } from '../../desk/class.js';
import type { Report } from '../../desk/teacher.js';
import type { Board, BoxView, Diary, Drill, Lesson, Reply, Submission } from '../../desk/types.js';

export class NotAllowed extends Error {}
const KEY = 'red-pen-teacher-code';
// A browser may refuse to keep things. Then the teacher types the code again next time.
export const teacherCode = {
  get: (): string => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } },
  set: (code: string): void => { try { localStorage.setItem(KEY, code); } catch { /* not kept */ } },
};

/** A random word for this browser, so each judge gets a fair share of the judge code. It says nothing about who they are. */
const visitor = (): string => {
  try { const v = localStorage.getItem('red-pen-visitor') ?? crypto.randomUUID(); localStorage.setItem('red-pen-visitor', v); return v; } catch { return ''; }
};
async function ask<T>(path: string, body?: object): Promise<T> {
  const headers = { 'content-type': 'application/json', 'x-teacher-code': teacherCode.get(), 'x-visitor': visitor() };
  const r = await fetch(path, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers });
  const answer = (await r.json().catch(() => ({ error: `Red Pen answered ${r.status}` }))) as T & { error?: string };
  if (r.status === 403) throw new NotAllowed(answer.error);
  if (!r.ok) throw new Error(answer.error);
  return answer;
}
export const getClass = () => Promise.all([ask<Submission[]>('/api/submissions'), ask<Shared[]>('/api/class'), ask<Drill | null>('/api/drill'), ask<{ on: boolean; talk: boolean }>('/api/box'), ask<Report>('/api/report')]);
export type Code = { who: 'teacher' | 'judge' | null; left: number | null };
export const checkCode = () => ask<Code>('/api/code');
export const lookInBox = () => ask<{ on: boolean; found: number }>('/api/box', {});
export const addWork = (student: string, link: string) => ask<Submission>('/api/submissions', { student, link });
export const markAgain = (id: string) => ask<Submission>(`/api/submissions/${id}/again`, {});
/** The teacher's word about a problem. It goes into the class register in Box too. */
export const teacherSays = (id: string, finding: string, no: boolean, add: string) => ask<Submission>(`/api/submissions/${id}/says/${finding}`, { no, add });
/** The student's own link. Only the teacher can make it. */
export const studentLink = (id: string, finding: string) => ask<{ key: string }>(`/api/submissions/${id}/link`).then(({ key }) => `${location.origin}/#talk/${id}/${finding}/${key}`);
export async function answerQuestion(id: string, finding: string, given: Blob | string, key?: string): Promise<Reply> {
  const headers = { 'content-type': typeof given === 'string' ? 'application/json' : given.type.split(';')[0], 'x-visitor': visitor(), ...(key ? { 'x-student-key': key } : {}) };
  const r = await fetch(`/api/submissions/${id}/talk/${finding}`, { method: 'POST', headers, body: typeof given === 'string' ? JSON.stringify({ text: given }) : given });
  const a = (await r.json().catch(() => ({ error: `Red Pen answered ${r.status}` }))) as Reply & { error?: string };
  if (!r.ok) throw new Error(a.error);
  return a;
}
export type InBox = BoxView & { register: string[][] };
export const nextLesson = () => ask<Lesson | null>('/api/lesson');
export const messageBoard = () => ask<Board>('/api/board');
export const diary = () => ask<Diary>('/api/diary');
export const inBox = () => ask<InBox | null>('/api/box-view');
export const startDrill = () => ask<Drill>('/api/drill', {});
export const together = (id: string, finding: string) => ask<Submission>(`/api/submissions/${id}/together/${finding}`, {});
export const replay = (id: string, finding: string) => ask<Submission>(`/api/submissions/${id}/replay/${finding}`, {});
