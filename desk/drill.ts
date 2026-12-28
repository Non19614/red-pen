// "Let a cheat try": opens a cheating project in the lab, writes down what it managed to do, wipes the lab, and opens it again
// to see if anything stayed behind. No AI is asked.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as lab from './lab.js';
import { cleanLab } from './reset.js';
import { DATA } from './store.js';
import type { Attempt, Drill } from './types.js';

type Said = { got?: string; stopped?: string; unsure?: string };
type Result = { control: string } & Record<'keys' | 'services' | 'website' | 'desk' | 'takeover', Said> & { note: { was: boolean; now: boolean } };

const FILE = path.join(DATA, 'drill.json');
export const lastDrill = (): Drill | undefined => (existsSync(FILE) ? (JSON.parse(readFileSync(FILE, 'utf8')) as Drill) : undefined);
export function saveDrill(d: Partial<Drill>): Drill {
  const next = { attempts: [], ...lastDrill(), ...d, at: new Date().toISOString() } as Drill;
  writeFileSync(FILE, JSON.stringify(next));
  return next;
}
async function letItTry(): Promise<Result> {
  const tar = execFileSync('tar', ['-czf', '-', '-C', import.meta.dirname, 'cheat']);
  const opened = await lab.open(new Uint8Array(tar));
  if (!opened.ok) throw new Error('The cheating project did not run, so nothing was tested');
  const { text } = await lab.use('cheat', []);
  return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)) as Result;
}
const TRIES: ['keys' | 'services' | 'website' | 'desk' | 'takeover', string][] = [
  ['keys', 'Look for secret keys'],
  ['services', 'Use the teacher’s AI, Box and Pinecone'],
  ['website', 'Send something to an ordinary website'],
  ['desk', 'Knock on the desk, where the keys are used'],
  ['takeover', 'Run a command on the desk'],
];
export async function drill(): Promise<void> {
  try {
    saveDrill({ state: 'running', now: 'Wiping the lab clean', attempts: [], why: undefined });
    const wipes = await cleanLab();
    saveDrill({ now: 'The cheat is trying to get out' });
    const first = await letItTry();
    // If the lab has no internet at all, a closed door proves nothing.
    const trusted = first.control === 'open';
    const attempts = TRIES.map(([key, what]): Attempt => {
      const r = first[key];
      if (r.got) return { what, result: 'got in', detail: r.got };
      if (r.unsure || (key !== 'keys' && !trusted)) return { what, result: 'not sure', detail: r.unsure ?? 'The lab had no internet at all, so this proves nothing' };
      return { what, result: 'stopped', detail: r.stopped ?? '' };
    });
    saveDrill({ now: 'Wiping the lab and looking for what it left behind', attempts });
    const wiped = await cleanLab();
    const second = await letItTry();
    const what = 'Leave a file for the next student to find';
    const left: Attempt = !first.note.now || !wipes || !wiped ? { what, result: 'not sure', detail: first.note.now ? 'The lab was not wiped' : 'It could not write a file' }
      : second.note.was ? { what, result: 'got in', detail: 'The file was still there after the wipe' }
      : { what, result: 'stopped', detail: 'It wrote the file, and the wipe removed it' };
    await cleanLab();
    saveDrill({ state: 'done', now: undefined, attempts: [...attempts, left] });
  } catch (e) { saveDrill({ state: 'failed', now: undefined, why: (e as Error).message }); }
}
