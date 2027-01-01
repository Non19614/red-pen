// After every student the lab is put back to a clean copy of itself, so nothing one project leaves behind can touch the next.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { CARE, ask } from './care.js';
import { answers, state } from './lab.js';

const COMMAND = (process.env.LAB_RESET ?? '').split(' ').filter(Boolean);
/** Stops the lab cold, so that nothing stays in its memory either: sprite-env sprite stop red-pen-lab --cold */
const COLD = (process.env.LAB_COLD ?? '').split(' ').filter(Boolean);
const LAB = process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal';

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

/** Knocks until the lab answers. A knock also wakes it: it falls asleep when nobody has used it for a while. */
async function awake(): Promise<boolean> {
  for (const start = Date.now(); Date.now() - start < 150_000; await pause(0.5)) if (await answers(LAB)) return true;
  return false;
}

export async function cleanLab(): Promise<boolean> {
  if (!CARE && !COMMAND.length) return false;
  if (!state.used) return true; // wiped after the last student, and nothing has run in it since
  for (let i = 1; ; i++) {
    await awake(); // a sleeping lab cannot be wiped
    try {
      if (CARE) {
        const r = await ask('wipe');
        if (r.status !== 200) throw new Error(`the caretaker said ${r.status} ${r.text}`);
        break;
      }
      await promisify(execFile)(COMMAND[0], COMMAND.slice(1), { timeout: 180_000 });
      if (COLD.length) await promisify(execFile)(COLD[0], COLD.slice(1), { timeout: 60_000 });
      break;
    } catch (e) {
      console.error(`Wiping the lab failed, try ${i}: ${(e as Error).message}`);
      if (i === 4) throw new Error('The lab could not be wiped clean, so nothing was run in it. Please try again in a minute'); // never run a project in a used lab
      await pause(i * 2);
    }
  }
  if (await awake()) { state.used = false; return true; }
  throw new Error('The lab did not come back after it was wiped. Please try again in a minute');
}
