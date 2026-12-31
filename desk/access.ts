// Who may spend AI credit. The teacher may do everything. A judge may have a few new projects marked, and nothing else.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';

const TEACHER = process.env.TEACHER_CODE ?? '';
const JUDGE = process.env.JUDGE_CODE ?? '';
const LIMIT = Number(process.env.JUDGE_PROJECTS ?? 8);
const EACH = Number(process.env.JUDGE_EACH ?? 2); // so the first judge cannot use up everybody's
const BOOK = path.join(DATA, 'judge-uses.json'); // kept on disk, so a restart does not give the uses back
type Uses = Record<string, number>;
const uses = (): Uses => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {});
const sum = (u: Uses) => Object.values(u).reduce((a, b) => a + b, 0);
const write = (u: Uses) => { mkdirSync(DATA, { recursive: true }); writeFileSync(BOOK, JSON.stringify(u)); };
/** All judges have one code, so their browser says which one this is: a random word it made up. It is a fair share, not a lock. */
export const visitor = (given: unknown): string => (typeof given === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(given) ? given : 'unknown');

const same = (given: string, code: string) => {
  const a = Buffer.from(given);
  const b = Buffer.from(code);
  return code !== '' && a.length === b.length && timingSafeEqual(a, b);
};
export type Who = 'teacher' | 'judge';
export function whoIs(given: string): Who | undefined {
  if (same(given, TEACHER)) return 'teacher'; // with no code set, nobody is the teacher
  return same(given, JUDGE) ? 'judge' : undefined;
}
/** The secret part of a student's own link. It opens the questions about one project and nothing else. */
export const studentKey = (id: string): string => createHmac('sha256', TEACHER || 'no teacher code').update(`talk ${id}`).digest('hex').slice(0, 24);
export const isStudent = (id: string, given: string): boolean => TEACHER !== '' && same(given, studentKey(id));
/** The dearest project so far cost 33 cents. With less than this, a project could stop halfway, so it is not started. */
const A_PROJECT = Number(process.env.A_PROJECT_USD ?? 0.35);
export const enoughFor = (usd: number): number => Math.max(0, Math.floor((usd + 1e-9) / A_PROJECT));
/** How many more projects this judge can have marked, with what is left of the AI credit. */
export function judgeLeft(who: string, credit = Infinity): number {
  const u = uses();
  return Math.max(0, Math.min(EACH - (u[who] ?? 0), LIMIT - sum(u), enoughFor(credit)));
}
/** Takes one of the judge's projects, or says there are none left. */
export function takeJudgeUse(who: string): void {
  const u = uses();
  const free = 'You can still open every clip and do the clicks again.';
  if (sum(u) >= LIMIT) throw new Error(`The judge code has been used for all ${LIMIT} projects. ${free}`);
  if ((u[who] ?? 0) >= EACH) throw new Error(`You have had ${EACH} projects marked. The rest are for the other judges. ${free}`);
  write({ ...u, [who]: (u[who] ?? 0) + 1 });
}
/** A project that stopped before it cost anything does not count. */
export function giveBack(who: string): void {
  const u = uses();
  if (u[who]) write({ ...u, [who]: u[who] - 1 });
}
