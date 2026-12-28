// Who may spend AI credit. The teacher may do everything. A judge may have a few new projects marked, and nothing else.
import { timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';

const TEACHER = process.env.TEACHER_CODE ?? '';
const JUDGE = process.env.JUDGE_CODE ?? '';
const LIMIT = Number(process.env.JUDGE_PROJECTS ?? 3);
const BOOK = path.join(DATA, 'judge-uses.txt'); // kept on disk, so a restart does not give the uses back
const used = () => (existsSync(BOOK) ? Number(readFileSync(BOOK, 'utf8')) || 0 : 0);

const same = (given: string, code: string) => {
  const a = Buffer.from(given);
  const b = Buffer.from(code);
  return code !== '' && a.length === b.length && timingSafeEqual(a, b);
};
export type Who = 'teacher' | 'judge';
export function whoIs(given: string): Who | undefined {
  if (!TEACHER || same(given, TEACHER)) return 'teacher';
  return same(given, JUDGE) ? 'judge' : undefined;
}
/** Takes one of the judge's projects, or says there are none left. */
export function takeJudgeUse(): void {
  const n = used();
  if (n >= LIMIT) throw new Error(`The judge code has been used for all ${LIMIT} projects. You can still open every clip and do the clicks again.`);
  mkdirSync(DATA, { recursive: true });
  writeFileSync(BOOK, String(n + 1));
}
