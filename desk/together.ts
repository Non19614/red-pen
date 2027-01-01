// "Before and after": the student's old version on the lab and the new version on a copy of it, with the same clicks at the same time.
// The two computers start out identical, so the student's change is the only difference. No AI is asked.
import { download } from './work.js';
import { type Lab, mainLab, labAt } from './lab.js';
import { cleanLab } from './reset.js';
import { load, save, saveClip } from './store.js';
import { TWIN_URL, makeTwin, removeTwin } from './twin.js';
import type { Finding, Submission, Together } from './types.js';

/** The two versions to compare, if the student has sent more than one. */
export const versions = (f: Finding) => (f.looks.length > 1 && f.looks[0].sha !== f.looks.at(-1)!.sha ? { before: f.looks[0].sha, after: f.looks.at(-1)!.sha } : undefined);

export async function together(s: Submission, id: string): Promise<void> {
  const f = s.findings.find((x) => x.id === id);
  const two = f && versions(f);
  if (!f || !two) return;
  // Read the notebook again each time: someone may have asked for something else on this project meanwhile.
  const tell = (more: Partial<Together>) => {
    const now = load(s.id);
    const g = now?.findings.find((x) => x.id === id);
    if (!now || !g) return;
    g.together = { ...g.together, ...more, at: new Date().toISOString() } as Together;
    save(now);
  };
  const run = async (on: Lab, sha: string, side: 'before' | 'after', good: boolean) => {
    const opened = await on.open(await download(s, sha));
    if (!opened.ok) throw new Error(`The version from ${side} the change could not be opened`);
    const title = good ? 'Fixed: the same clicks, on the new version' : side === 'before' ? 'Before: the first version' : f.title;
    const u = await on.use(`${s.id}-${side}-${f.id}`, f.steps, f.seed, s.fakes, { title, show: f.show, console: f.console, zoom: f.zoom, good });
    const clip = u.clip ? await on.clip(u.clip) : undefined;
    if (!clip) throw new Error('The lab could not film it this time');
    const name = `${f.id}-${side}.mp4`;
    saveClip(s, name, clip);
    return name;
  };
  try {
    tell({ state: 'running', now: 'Wiping the lab clean' });
    await cleanLab();
    tell({ now: 'Getting a second lab ready, the same as the first' });
    const seconds = await makeTwin();
    tell({ now: 'Running both versions with the same clicks', seconds });
    // Wait for both, even if one fails, so nothing is still running when the copy is deleted.
    const done = await Promise.allSettled([run(mainLab, two.before, 'before', false), run(labAt(TWIN_URL), two.after, 'after', f.status === 'fixed')]);
    const failed = done.find((d) => d.status === 'rejected');
    if (failed) throw (failed as PromiseRejectedResult).reason;
    const [before, after] = done.map((d) => (d as PromiseFulfilledResult<string>).value);
    tell({ state: 'done', now: undefined, before, after });
  } catch (e) { tell({ state: 'failed', now: undefined, why: (e as Error).message }); }
  finally { await removeTwin(); }
}
