// What is in the teacher's Box right now, for the page. Judges and visitors can't open that folder, so Red Pen shows it: read from Box itself, every 5 minutes.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { exchange } from './between.js';
import * as box from './box.js';
import { NAME } from './register.js';
import { DATA, all } from './store.js';
import type { BoxView } from './types.js';

const BOOK = path.join(DATA, 'box-view.json');
const FIRST = 'Who to see first.txt';
const LESSON = 'Next lesson.txt';
export const boxView = (): BoxView | undefined => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : undefined);
/** A student's link opens their own question, so it is never shown to others. */
export const hideLinks = (t: string): string => t.replace(/https?:\/\/\S+/g, '(their own link)');

export async function lookAtBox(): Promise<void> {
  const own = all().filter((s) => !s.guest);
  const { files, folders } = await box.top();
  const words = async (id?: string) => (id ? new TextDecoder().decode(await box.fetchFile(id)) : undefined);
  const s = own.find((x) => x.box?.note && x.state === 'done');
  const text = await words(s?.box?.note).catch(() => undefined);
  const first = await words(files.find((f) => f.name === FIRST)?.id).catch(() => undefined);
  const view: BoxView = {
    at: new Date().toISOString(),
    // Only what belongs to Red Pen and the students on the page. Anything else in the folder is not for the public.
    files: files.map((f) => f.name).filter((n) => n === FIRST || n === NAME || n === LESSON),
    folders: folders.filter((n) => own.some((x) => x.student === n)),
    asked: (await box.briefs()).map((b) => b.name).filter((n) => !/^check /i.test(n)),
    first: first && hideLinks(first),
    lesson: await words(files.find((f) => f.name === LESSON)?.id).catch(() => undefined),
    between: await exchange(own).catch(() => undefined),
    note: s && text ? { student: s.student, text: hideLinks(text) } : undefined,
  };
  mkdirSync(DATA, { recursive: true });
  writeFileSync(BOOK, JSON.stringify(view));
}
