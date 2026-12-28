// Films a problem again, with captions, and looks at the last picture. If a teacher could not see it in the clip, it is not reported.
import { JUDGE, ask } from './ai.js';
import * as lab from './lab.js';
import { RULES, picture, seen } from './prompts.js';
import type { Fake, Film, Show, Step } from './types.js';

export type Filmed = { clip: Uint8Array; steps: Step[]; film: Film };
type Look = { seen: boolean; why: string; show?: Show; console?: boolean; zoom?: number; extra?: Step[] };

export async function filmIt(id: string, want: { film: Film; steps: Step[]; seed: number; fakes: Fake[]; note: string; expected: string }): Promise<Filmed | undefined> {
  let film = want.film;
  let steps = want.steps;
  for (let go = 1; go <= 3; go++) {
    const u = await lab.use(`${id}-${go}`, steps, want.seed, want.fakes, film);
    if (!u.shot) return undefined;
    const what = film.good ? 'that this now works' : 'this fault';
    const { value } = await ask<Look>(JUDGE, RULES, [
      { text: `A clip was filmed to show a teacher ${what}:\n${film.title}\n${want.note}\nWhat should happen: ${want.expected}\n\nWhat happened in this filming:\n${seen(u)}\nelements on screen:\n${u.elements.slice(0, 60).join('\n')}\n\nThis is the last picture of the clip. The bars at the bottom are captions added by the tool.` },
      picture(u.shot),
      { text: `Can a teacher who sees only this picture and its captions see ${film.good ? 'the right result' : 'the fault'} itself? The coloured title bar alone is not proof: the result, the missing thing, the error or the message must be visible in the page or in the other captions. If not, say how to film it better: "show" = where to scroll, "console" = true if a console message must be visible, "zoom" = 0.3 to 0.8 if the page is too big to fit what matters on one screen, "extra" = at most 3 more steps to add at the end that bring it into view.\nJSON: {"seen":true,"why":"","show":{"css":""},"console":false,"zoom":1,"extra":[]}` },
    ], 'low');
    if (value.seen === true) {
      const clip = u.clip ? await lab.clip(u.clip) : undefined;
      return clip && { clip, steps, film };
    }
    film = { ...film, show: value.show?.css || value.show?.text ? value.show : film.show, console: value.console ?? film.console, zoom: value.zoom ?? film.zoom };
    if (Array.isArray(value.extra)) steps = [...want.steps, ...value.extra.slice(0, 3)];
  }
  return undefined;
}
