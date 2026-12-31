// What the teacher asked for. It is a file in Box, in the folder "What I asked for", with the name of the assignment: "Maze game.pdf" is for every maze game.
// Red Pen checks each project against it, and says for each line: it works, it is broken, it is missing, or it is not sure.
import * as box from './box.js';
import { wordsIn } from './words.js';
import type { Asked, Finding } from './types.js';

export type Brief = { name: string; text: string };
const words = (t: string) => t.toLowerCase().replace(/\.[a-z0-9]{1,5}$/, '').split(/[^\p{L}\p{N}]+/u).filter((w) => w && !/^(the|a|an|my|game|app|project|assignment|brief|photo|picture|scan)$/.test(w));

/** "Maze game" is for "Maze-Escape-Project-One", and "Tic tac toe" for "tic-tac-toe". The brief that names the project most exactly wins. If two do, the first wins, which is the newest. */
export function pick<T extends { name: string }>(briefs: T[], project: string): T | undefined {
  const has = new Set(words(project));
  const joined = words(project).join('');
  return briefs.map((b) => ({ b, w: words(b.name) }))
    .filter(({ w }) => w.length && (w.every((x) => has.has(x)) || joined.includes(w.join(''))))
    .sort((x, y) => y.w.join('').length - x.w.join('').length)[0]?.b;
}
export async function briefFor(project: string): Promise<Brief | undefined> {
  const found = pick(await box.briefs(), project);
  if (!found) return undefined;
  const text = (await wordsIn(await box.fetchFile(found.id), found.name)).slice(0, 4000);
  return { name: found.name.replace(/\.[a-z0-9]{1,5}$/i, ''), text };
}

/** What the plan says about one line of the brief: which checks show it, or that it is nowhere in the project. */
export type Wanted = { want?: unknown; checks?: unknown; missing?: unknown };
type Seen = { state: 'works' | 'broken' | 'unsure'; finding?: string };

/** The answer for each line. Worked in one check and broke in another: "partly", so one bug is not counted as if nothing worked. Without a check that worked, nothing is called working. */
export function settle(wanted: Wanted[], seen: Map<number, Seen>, sha: string): Asked[] {
  return wanted.filter((w) => typeof w?.want === 'string' && w.want.trim()).slice(0, 12).map((w) => {
    const checks = (Array.isArray(w.checks) ? w.checks : []).map((n) => seen.get(Number(n))).filter((x): x is Seen => !!x);
    const bad = checks.find((c) => c.state === 'broken');
    const state: Asked['state'] = bad ? (checks.some((c) => c.state === 'works') ? 'partly' : 'broken') : checks.length ? (checks.every((c) => c.state === 'works') ? 'works' : 'unsure') : w.missing === true ? 'missing' : 'unsure';
    return { want: String(w.want).trim().slice(0, 160), state, finding: bad?.finding, sha };
  });
}
/** After a new version, a line that hangs on a problem follows that problem. The other lines were not looked at again, and keep the version they were seen in. */
export function follow(asked: Asked[], findings: Finding[], sha: string): Asked[] {
  return asked.map((a) => {
    const f = findings.find((x) => x.id === a.finding);
    return f ? { ...a, state: f.status === 'fixed' ? 'works' : f.status === 'broken' ? a.state === 'partly' ? 'partly' : 'broken' : 'unsure', sha } : a;
  });
}
