// What the planner made of the class, and a voice for anybody who would rather listen than read.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Lesson } from '../../desk/types.js';
import { nextLesson } from './api.js';
import { Play, Underline } from './Pen.js';
import { plural } from './words.js';

/** Reads something out loud, and stops when it is pressed again. */
export function Aloud({ src, children }: { src: string; children: string }) {
  const [state, setState] = useState<'' | 'wait' | 'on' | 'bad'>('');
  const sound = useRef<HTMLAudioElement>();
  useEffect(() => () => sound.current?.pause(), []);
  const press = () => {
    if (state === 'on' || state === 'wait') { sound.current?.pause(); setState(''); return; }
    const a = new Audio(src);
    sound.current?.pause();
    sound.current = a;
    a.onplaying = () => setState('on');
    a.onended = () => setState('');
    a.onerror = () => setState('bad');
    setState('wait');
    a.play().catch(() => setState('bad'));
  };
  return <button class="key small aloud" aria-pressed={state === 'on'} onClick={press}>{state === 'on' ? <i class="square" /> : <Play />}{state === 'bad' ? 'No sound right now' : state === 'on' ? 'Stop reading' : state === 'wait' ? 'Getting the voice' : children}</button>;
}

export function NextLesson({ talk }: { talk: boolean }) {
  const [l, set] = useState<Lesson | null>(null);
  useEffect(() => { nextLesson().then(set, () => 0); }, []);
  if (!l) return null;
  return (
    <section class="teach lesson">
      <h2>Your next <Underline seed={13}>lesson</Underline></h2>
      <div class="lesson-in">
        <div>
          <h3>{l.topic}</h3>
          <p>{l.why}</p>
          <p class="soft">For {l.students.join(', ')}. I read {plural(l.read, 'open problem')}{l.listener ? `, ${l.listener} of them from answers out loud,` : ''} and looked for the same idea {plural(l.searches, 'time')}.</p>
          {talk && <Aloud src="/say/lesson.mp3">Read it to me</Aloud>}
        </div>
        <div>
          <ol>{l.steps.map((s) => <li key={s.do}><b>{s.minutes} min</b><span>{s.do}</span></li>)}</ol>
          {l.code && <pre>{l.code}</pre>}
          <p><b>Ask the class:</b> {l.ask}</p>
        </div>
      </div>
    </section>
  );
}
