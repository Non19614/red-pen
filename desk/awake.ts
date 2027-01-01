// A keep-awake lease: while there is work, this Sprite may not fall asleep, even when nobody has the page open.
// The lease is short and is taken again while the work goes on, so if this program dies the Sprite can still sleep.
// It is given back when the work ends.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const COMMAND = (process.env.KEEP_AWAKE ?? '').split(' ').filter(Boolean); // such as: sprite-env keep-awake --for 5m
const RELEASE = (process.env.KEEP_AWAKE_RELEASE ?? '').split(' ').filter(Boolean); // such as: sprite-env keep-awake --release
const EVERY = Number(process.env.KEEP_AWAKE_EVERY ?? 60) * 1000;
export type Lease = { taken: number; failed: number; last?: string };
export const lease: Lease = { taken: 0, failed: 0 };
async function take(): Promise<void> {
  try {
    await promisify(execFile)(COMMAND[0], COMMAND.slice(1), { timeout: 20_000 });
    lease.taken++;
    lease.last = new Date().toISOString();
  } catch (e) {
    lease.failed++;
    console.error(`Could not hold the desk awake: ${(e as Error).message}`);
  }
}
/** Holds the Sprite awake until the work is over, however it ends. */
export async function heldAwake<T>(work: () => Promise<T>): Promise<T> {
  if (!COMMAND.length) return work();
  await take(); // before the work, not beside it
  const again = setInterval(() => void take(), EVERY);
  try { return await work(); } finally {
    clearInterval(again);
    if (RELEASE.length) await promisify(execFile)(RELEASE[0], RELEASE.slice(1), { timeout: 20_000 }).catch((e: Error) => console.error(`Could not give the lease back: ${e.message}`)); // it ends by itself too
  }
}
