// The desk's own diary: every time this Sprite woke, what woke it, how long it had slept, and what it did about it.
// A Sprite that falls asleep stops its programs, or freezes them. Either way a clock that ticks every few seconds shows a hole where the sleep was.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';

export type Why = 'github' | 'box' | 'clock' | 'page' | 'start';
export type Wake = { at: string; why: Why; /** seconds without a tick before it */ slept: number; /** this program had to start again: it was stopped and not only frozen */ restarted: boolean; did: string[] };
const BOOK = path.join(DATA, 'diary.json');
const TICK = path.join(DATA, 'awake.txt'); // kept on disk, so a cold start knows when the last one ended
const HOLE = Number(process.env.SLEPT_AFTER ?? 45) * 1000;

const write = (file: string, text: string) => { mkdirSync(DATA, { recursive: true }); writeFileSync(`${file}.new`, text); renameSync(`${file}.new`, file); };
export const diary = (): Wake[] => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : []);
const lastTick = (): number => (existsSync(TICK) ? Number(readFileSync(TICK, 'utf8')) || 0 : 0);
let fresh = true; // nothing has been written since this process began
/** Somebody or something needs the desk. Writes a line if it was asleep, and says if it was. */
export function woke(why: Why, now = Date.now()): boolean {
  const before = lastTick();
  const slept = before ? now - before : 0;
  const restarted = fresh;
  fresh = false;
  write(TICK, String(now));
  if (slept < HOLE && !restarted) return false;
  write(BOOK, JSON.stringify([...diary(), { at: new Date(now).toISOString(), why, slept: Math.round(slept / 1000), restarted, did: [] }].slice(-300)));
  return true;
}
/** Was it asleep until just now, with nobody named for it yet? */
export const justWoke = (now = Date.now()): boolean => fresh || now - lastTick() >= HOLE;
/** What it did since it last woke. */
export function did(text: string): void {
  const all = diary();
  const last = all.at(-1);
  if (!last || last.did.at(-1) === text || last.did.length >= 12) return;
  last.did.push(text.slice(0, 160));
  write(BOOK, JSON.stringify(all));
}
/** The tick. It says nothing about a hole: whoever comes next knows why it ended. */
export function tick(now = Date.now()): void {
  const before = lastTick();
  if (!fresh && now - before < HOLE) write(TICK, String(now));
}
/** What the page shows: the newest first, and the last 24 hours in numbers. */
export function diaryFor(now = Date.now()): { wakes: Wake[]; day: Partial<Record<Why, number>> & { times: number; slept: number } } {
  const all = diary();
  const today = all.filter((w) => Date.parse(w.at) > now - 86_400_000);
  const day = { times: today.length, slept: today.reduce((sum, w) => sum + w.slept, 0) } as Partial<Record<Why, number>> & { times: number; slept: number };
  for (const w of today) day[w.why] = (day[w.why] ?? 0) + 1;
  return { wakes: all.slice(-20).reverse(), day };
}
export const startAgain = (): void => { fresh = true; }; // for the tests: as if this were a new process
