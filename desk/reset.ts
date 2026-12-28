// After every student the lab is put back to a clean copy of itself, so nothing one project leaves behind can touch the next.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const COMMAND = (process.env.LAB_RESET ?? '').split(' ').filter(Boolean);
const LAB = process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal';

export async function cleanLab(): Promise<boolean> {
  if (!COMMAND.length) return false;
  await promisify(execFile)(COMMAND[0], COMMAND.slice(1), { timeout: 180_000 });
  for (let i = 0; i < 40; i++) {
    const ok = await fetch(`${LAB}/health`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
    if (ok) return true;
    await new Promise((done) => setTimeout(done, 3000));
  }
  throw new Error('The lab did not come back after it was cleaned');
}
