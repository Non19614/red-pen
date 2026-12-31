// Which problem of another student is closest to this one? The planner finds it in Pinecone. Kept beside the notebook, like the talks.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DATA } from './store.js';
import type { Submission } from './types.js';

type Pair = { /** the other problem, if Pinecone found one */ to?: string; at: string };
const BOOK = path.join(DATA, 'alike.json');
export const pairs = (): Record<string, Pair> => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : {});
/** Read and written in one go, so two agents that finish at the same moment never lose each other's line. */
export function pair(id: string, to?: string): void {
  mkdirSync(DATA, { recursive: true });
  writeFileSync(BOOK, JSON.stringify({ ...pairs(), [id]: { to, at: new Date().toISOString() } }, null, 1));
}
export function withAlike(s: Submission): Submission {
  const p = pairs();
  return { ...s, findings: s.findings.map((f) => (p[f.id]?.to ? { ...f, alike: p[f.id].to } : f)) };
}
