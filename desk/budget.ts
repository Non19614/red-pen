// Where AI spending stops. It is set once, on top of what was already spent, so putting the page live again never adds to it.
// npx tsx budget.ts        keeps the stop, or makes one 1.80 above what was spent
// npx tsx budget.ts 0.50   sets a new one, 0.50 above what was spent
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export function stopAt(spent: number, file: string, budget?: number): number {
  const kept = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0;
  if (budget === undefined && kept > 0) return kept;
  const add = budget ?? 1.8;
  if (!(add >= 0)) throw new Error('The budget must be a number of dollars, such as 1.80');
  const stop = Math.round((spent + add) * 100) / 100;
  writeFileSync(file, String(stop));
  return stop;
}
if (process.argv[1] && path.basename(process.argv[1]) === 'budget.ts') {
  const { spent } = await import('./ai.js');
  const stop = stopAt(spent(), '../stop-at.txt', process.argv[2] ? Number(process.argv[2]) : undefined);
  console.log(`STOP ${stop.toFixed(2)} ${spent().toFixed(2)}`);
}
