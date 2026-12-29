// After every student the lab is put back to a clean copy of itself, so nothing one project leaves behind can touch the next.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const COMMAND = (process.env.LAB_RESET ?? '').split(' ').filter(Boolean);
const LAB = process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal';

const pause = (seconds: number) => new Promise((done) => setTimeout(done, seconds * 1000));

/** Knocks until the lab answers. A knock also wakes it: it falls asleep when nobody has used it for a while. */
async function awake(): Promise<boolean> {
  for (let i = 0; i < 40; i++) {
    if (await fetch(`${LAB}/health`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false)) return true;
    await pause(3);
  }
  return false;
}

export async function cleanLab(): Promise<boolean> {
  if (!COMMAND.length) return false;
  for (let i = 1; ; i++) {
    await awake(); // a sleeping lab cannot be wiped
    try {
      await promisify(execFile)(COMMAND[0], COMMAND.slice(1), { timeout: 180_000 });
      break;
    } catch (e) {
      console.error(`Wiping the lab failed, try ${i}: ${(e as Error).message}`);
      if (i === 4) throw new Error('The lab could not be wiped clean, so nothing was run in it. Please try again in a minute'); // never run a project in a used lab
      await pause(i * 2);
    }
  }
  if (await awake()) return true;
  throw new Error('The lab did not come back after it was wiped. Please try again in a minute');
}
