// Red Pen's notebook: one JSON file and one folder of clips per submission. Nothing leaves this computer from here.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Stage, Submission } from './types.js';

export const DATA = process.env.DATA_DIR ?? '../data';
const file = (id: string) => path.join(DATA, id, 'submission.json');

export function save(s: Submission): Submission {
  mkdirSync(path.join(DATA, s.id), { recursive: true });
  writeFileSync(`${file(s.id)}.new`, JSON.stringify(s, null, 1));
  renameSync(`${file(s.id)}.new`, file(s.id)); // never leave a half-written note behind
  return s;
}
export const load = (id: string): Submission | undefined => (/^[\w-]+$/.test(id) && existsSync(file(id)) ? JSON.parse(readFileSync(file(id), 'utf8')) : undefined);
export const all = (): Submission[] =>
  (existsSync(DATA) ? readdirSync(DATA) : []).map(load).filter((s): s is Submission => !!s).sort((a, b) => b.addedAt.localeCompare(a.addedAt));

export function note(s: Submission, text: string): void {
  s.log.push({ at: new Date().toISOString(), text });
  console.log(`   [${s.student}] ${text}`);
  save(s);
}
/** Tells the page what is happening now, and how far along it is. */
export function stage(s: Submission, name: Stage, done?: number, of?: number): void {
  const now = new Date().toISOString();
  const same = s.progress?.stage === name;
  s.progress = { stage: name, since: same ? s.progress!.since : now, startedAt: s.progress?.startedAt ?? now, done, of };
  save(s);
}
/** Shows the teacher what the lab sees right now. */
export function showNow(s: Submission, jpeg: string): void {
  if (!jpeg) return;
  writeFileSync(path.join(DATA, s.id, 'now.jpg'), Buffer.from(jpeg, 'base64'));
  s.picture = new Date().toISOString();
}
export const saveClip = (s: Submission, name: string, data: Uint8Array) => writeFileSync(path.join(DATA, s.id, name), data);
export const readClip = (s: Submission, name: string) => readFileSync(path.join(DATA, s.id, path.basename(name)));
export const slug = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
