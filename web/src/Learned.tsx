// What one student's project taught Red Pen: an old break, why Pinecone brought it back, and the same idea breaking this project.
import { useEffect, useRef } from 'preact/hooks';
import type { Finding, Origin, Submission } from '../../desk/types.js';
import { Mark, Play } from './Pen.js';
import { breakIn, nth, plural, projectName, stepWord } from './words.js';

export function Learned({ s, f, origin: o, all }: { s: Submission; f: Finding; origin: Origin; all: Submission[] }) {
  const box = useRef<HTMLDivElement>(null);
  const old = breakIn(all, o.id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The class page can lead straight here.
  useEffect(() => { if (location.hash.endsWith('/learned')) setTimeout(() => box.current?.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }), 60); }, [f.id, location.hash]);
  const watch = () => box.current?.querySelectorAll('video').forEach((v) => { v.currentTime = 0; void v.play(); });
  if (!old) return null;
  const clipOf = (x: Finding) => x.looks.find((l) => l.status === 'broken' && l.clip)?.clip;
  const side = (at: Submission, x: Finding, label: string) => (
    <figure>
      <div class="photo">{clipOf(x) ? <video src={`/clips/${at.id}/${clipOf(x)}`} muted playsInline preload="auto" onClick={watch} aria-label={`${label}: ${x.title}`} /> : <div class="blank"><Mark kind="broken" /></div>}</div>
      <figcaption><b>{label}</b><Mark kind="broken" /><span>{at.student}, {projectName(at)}</span></figcaption>
    </figure>
  );
  const place = (n: number | undefined, of: number, what: string) => (n ? `${n === 1 ? 'Closest' : `${nth(n)} closest`} of ${plural(of, what)}` : 'Nothing in common');
  return (
    <div class="together learned" ref={box}>
      <div class="together-words">
        <h3>An earlier break led Red Pen here</h3>
        <p>Red Pen keeps the clicks that broke each project in Pinecone. When a new project comes in, it looks for the breaks that suit it best and tries them. This one was not on Red Pen’s own list.</p>
        <button class="key red" onClick={watch}><span class="cap"><Play /></span>Play both</button>
      </div>
      <div class="pair">{side(old.s, old.f, 'Broke first')}{side(s, f, 'Then broke here')}</div>
      <div class="why-this">
        <div>
          <h4>The clicks it remembered</h4>
          <ol class="clicks">{old.f.steps.map((x, i) => <li key={i}>{stepWord(x)}</li>)}</ol>
        </div>
        <div>
          <h4>Why Pinecone brought it back</h4>
          <dl>
            <div><dt>Meaning</dt><dd>{place(o.meaning, o.projects, 'earlier project')}</dd></div>
            <div><dt>Words on the page</dt><dd>{place(o.words, o.projects, 'earlier project')}</dd></div>
            <div><dt>Code</dt><dd>{place(o.code, o.breaks, 'earlier break')}</dd></div>
          </dl>
        </div>
      </div>
      <p class="small">Pinecone brought back {plural(o.brought, 'old break')}. Red Pen judged that {o.fitted} could happen here, and this one did.{o.later ? ` The three places were worked out again on ${new Date(o.at).toLocaleDateString([], { dateStyle: 'medium' })}, with the same search.` : ''} No student names are kept in Pinecone.</p>
    </div>
  );
}
