// Remembers when Red Pen looked for new work, and if anybody was using the page then. It is how I know that it works while nobody is watching.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';

const BOOK = path.join(DATA, 'looks.json');
const QUIET = 120_000; // an open page asks for news every 15 seconds, so after 2 minutes nobody has it open
type Look = { at: string; /** seconds since the page was last used */ quiet: number };
let used = Date.now(); // a restart is somebody at work too
export const pageUsed = (now = Date.now()): void => { used = now; };
export const looks = (): Look[] => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : []);
export function looked(now = Date.now()): void {
  mkdirSync(DATA, { recursive: true });
  writeFileSync(BOOK, JSON.stringify([...looks(), { at: new Date(now).toISOString(), quiet: Math.round((now - used) / 1000) }].slice(-600)));
}
/** How often it looked in the last 24 hours, and how often of those while nobody had the page open. */
export function lastDay(now = Date.now()): { times: number; alone: number } {
  const day = looks().filter((l) => Date.parse(l.at) > now - 86_400_000);
  return { times: day.length, alone: day.filter((l) => l.quiet * 1000 >= QUIET).length };
}
