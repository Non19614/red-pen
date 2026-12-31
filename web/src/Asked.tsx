// What the teacher asked for in Box, line by line, and how this project did.
import { useEffect, useRef } from 'preact/hooks';
import type { Asked as Line, Submission } from '../../desk/types.js';
import { Mark } from './Pen.js';
import { go } from './route.js';

const SAYS = { works: 'Works', partly: 'Works, but not always', broken: 'Broken', missing: 'I could not find it', unsure: 'Not sure, please look' } as const;
const SIGN = { works: 'fixed', partly: 'unsure', broken: 'broken', missing: 'broken', unsure: 'unsure' } as const;
export const met = (s: Submission) => (s.asked ?? []).filter((a) => a.state === 'works').length;

export function Asked({ s }: { s: Submission }) {
  const box = useRef<HTMLElement>(null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => box.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }), [s.id]);
  const older = (a: Line) => a.sha !== s.sha;
  return (
    <section class="board asked" ref={box} aria-label={`What you asked for: ${s.student}`}>
      <div class="board-words">
        <h2>You asked for {s.asked!.length} things. {met(s)} {met(s) === 1 ? 'works' : 'work'}.</h2>
        <p>Red Pen read “{s.brief}” from your Box and tried each line on {s.student}’s project.</p>
        <p class="small">It can miss things. A line without a clip is what Red Pen saw, not proof.</p>
      </div>
      <ol>{s.asked!.map((a) => (
        <li key={a.want}>
          <Mark kind={SIGN[a.state]} />
          <p>{a.want}{a.state === 'partly' && <small>{SAYS.partly}</small>}{a.said && <small>You said this is not a problem</small>}{older(a) && <small>Seen in the version before</small>}</p>
          {a.finding ? <button class="key glass small" onClick={() => go(`${s.id}/${a.finding}`)}>Watch it</button> : <span>{SAYS[a.state]}</span>}
        </li>
      ))}</ol>
    </section>
  );
}
