// Asks the caretaker, a Sprite of its own, to do something to the lab. Without a caretaker the desk does it itself, as it did before.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { answers } from './lab.js';

const FILE = path.join(import.meta.dirname, '../caretaker.txt'); // written by caretaker.sh once everything there has passed
function address(): string {
  if (process.env.CARE_URL !== undefined) return process.env.CARE_URL;
  try { return readFileSync(FILE, 'utf8').trim(); } catch { return ''; }
}
export const CARE = address();

export async function ask(what: 'wipe' | 'copy' | 'delete-copy'): Promise<{ status: number; text: string }> {
  // It may be asleep. A knock wakes it.
  for (let i = 0; i < 30 && !(await answers(CARE)); i++) await new Promise((done) => setTimeout(done, 500));
  const r = await fetch(`${CARE}/${what}`, { method: 'POST', headers: { connection: 'close' }, signal: AbortSignal.timeout(260_000) });
  return { status: r.status, text: (await r.text()).slice(0, 300) };
}
