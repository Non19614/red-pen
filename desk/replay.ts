// "Do these clicks again now": opens the same version in a clean lab and films the same clicks. No AI is asked, so it costs nothing.
import { download } from './github.js';
import * as lab from './lab.js';
import { cleanLab } from './reset.js';
import { load, save, saveClip } from './store.js';
import type { Replay, Submission } from './types.js';

export async function replay(s: Submission, id: string): Promise<void> {
  const f = s.findings.find((x) => x.id === id);
  if (!f?.replay) return;
  // Read the notebook again each time: someone may have asked for another replay of this project meanwhile.
  const tell = (more: Partial<Replay>) => {
    const now = load(s.id);
    const g = now?.findings.find((x) => x.id === id);
    if (!now || !g) return;
    g.replay = { ...g.replay, ...more, at: new Date().toISOString() } as Replay;
    save(now);
  };
  tell({ state: 'running' });
  try {
    await cleanLab();
    await lab.open(await download(s.repo, s.sha));
    const title = f.status === 'fixed' ? 'Fixed: the same clicks, done again just now' : f.title;
    const u = await lab.use(`${s.id}-replay-${f.id}`, f.steps, f.seed, s.fakes, { title, show: f.show, console: f.console, zoom: f.zoom, good: f.status === 'fixed' });
    const clip = u.clip ? await lab.clip(u.clip) : undefined;
    if (!clip) throw new Error('The lab could not film it this time');
    const name = `${f.id}-replay.mp4`;
    saveClip(s, name, clip);
    tell({ state: 'done', clip: name });
  } catch (e) { tell({ state: 'failed', why: (e as Error).message }); }
}
