// Says what Red Pen is doing right now, how far along it is, and for how long. Something on it always moves.
import { useEffect, useState } from 'preact/hooks';
import type { Stage, Submission } from '../../desk/types.js';
import { Mark } from './Pen.js';

const STAGES: [Stage, string, string][] = [
  ['cleaning', 'Clean the lab', 'Nothing from the last student is left behind.'],
  ['reading', 'Read the project', 'It reads the code and decides what to try.'],
  ['trying', 'Use it', 'It clicks and types like a real person, and does everything twice.'],
  ['judging', 'Look closely', 'It compares what happened with what should happen.'],
  ['filming', 'Film the problems', 'Each problem is done again for a short clip.'],
];
export const Spinner = () => <span class="spinner" aria-hidden="true" />;

export function doing(s: Submission): string {
  if (s.state === 'waiting') return 'Waiting for its turn';
  const p = s.progress;
  const count = p?.of ? ` ${(p.done ?? 0) + 1} of ${p.of}` : '';
  switch (p?.stage) {
    case 'reading': return 'Reading the code';
    case 'trying': return `Using it, try${count}`;
    case 'judging': return 'Looking closely';
    case 'filming': return `Filming problem${count}`;
    default: return 'Cleaning the lab';
  }
}
/** Seconds since a moment, counting up while someone watches. */
function useSince(from?: string): string {
  const [now, tick] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => tick(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (!from) return '';
  const s = Math.max(0, Math.round((now - Date.parse(from)) / 1000));
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`;
}

export function Steps({ s, ahead }: { s: Submission; ahead: number }) {
  const spent = useSince(s.progress?.startedAt);
  const waiting = s.state === 'waiting';
  const at = waiting ? -1 : s.state === 'marking' ? STAGES.findIndex(([name]) => name === (s.progress?.stage ?? 'cleaning')) : STAGES.length;
  const p = s.progress;
  return (
    <div class="steps-side">
      {at < STAGES.length && (
        <p class="right-now" role="status"><Spinner />
          <span>{waiting ? <>Waiting for its turn{ahead > 0 && `. ${ahead === 1 ? 'One project is' : `${ahead} projects are`} before it`}</> : <>{doing(s)}<small>{spent}. Usually 1 to 7 minutes</small></>}</span>
        </p>
      )}
      <ol class="steps">
        {STAGES.map(([name, title, says], i) => (
          <li key={name} class={i < at ? 'past' : i === at ? 'current' : ''} aria-current={i === at ? 'step' : undefined}>
            <span class="dot" aria-hidden="true">{i < at && <Mark kind="fixed" seed={i + 1} />}</span>
            <h2>{title}</h2>
            <p>{says}</p>
            {i === at && p?.of ? <progress max={p.of} value={p.done ?? 0} aria-label={`${title}: ${p.done ?? 0} of ${p.of} done`} /> : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
