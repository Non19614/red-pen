// One problem, opened on the green board: what broke on the left, the clip taped up on the right.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Finding, Submission } from '../../desk/types.js';
import { NotAllowed, replay, studentLink, teacherSays } from './api.js';
import { Said } from './Talk.js';
import { Learned } from './Learned.js';
import { Together } from './Together.js';
import { Mark, Play } from './Pen.js';
import { Spinner } from './Progress.js';
import { go } from './route.js';
import { likeIt, noteForStudent, projectName, readable } from './words.js';

const TAKE = { broken: 'broken', fixed: 'fixed', unsure: 'not sure' } as const;

export function Problem({ s, f, all, refresh }: { s: Submission; f: Finding; all: Submission[]; refresh: () => void }) {
  const clips = f.looks.map((look, i) => ({ name: look.clip, label: i === 0 ? 'First time' : `After fix ${f.looks.length > 2 ? i : ''}`.trim(), kind: look.status })).filter((c) => c.name);
  const live = f.replay?.state === 'done' && f.replay.clip ? { name: f.replay.clip, label: 'Just now', kind: f.status } : undefined;
  const takes = live ? [...clips, live] : clips;
  const newest = takes.at(-1)?.name;
  const [chosen, choose] = useState(newest);
  const screen = useRef<HTMLDivElement>(null);
  const [said, say] = useState('');
  useEffect(() => choose(newest), [newest]);

  const near = likeIt(all, s, f);
  const n = s.findings.indexOf(f);
  const busy = f.replay?.state === 'waiting' || f.replay?.state === 'running';
  const last = f.looks.at(-1);
  const kept = f.looks.filter((l) => l.boxVersion).length;
  const again = () => { say(''); replay(s.id, f.id).then(refresh, (e: Error) => say(e.message)); };
  const copy = () => navigator.clipboard.writeText(noteForStudent(f)).then(() => say('Note copied'), () => say('Your browser did not allow copying'));
  const [linked, setLinked] = useState('');
  const makeLink = async () => { const link = await studentLink(s.id, f.id); await navigator.clipboard.writeText(link).then(() => setLinked(`Copied. Only send it to ${s.student}: what they say is kept for you.`), () => setLinked(link)); };
  const copyLink = () => makeLink().catch((e: Error) => { if (e instanceof NotAllowed) dispatchEvent(new CustomEvent('need-code', { detail: makeLink })); else setLinked(e.message); });
  const watchAgain = () => { const v = screen.current?.querySelector('video'); if (v) { v.currentTime = 0; void v.play(); } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Bring the clip into view when a problem is opened, and again when a new clip is ready. On a small screen it sits above the button.
  const taped = useRef<HTMLElement>(null);
  const wasBusy = useRef(false);
  const [fresh, setFresh] = useState(false);
  const show = () => /\/(together|learned)$/.test(location.hash) || taped.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  useEffect(() => { setFresh(false); wasBusy.current = false; show(); }, [f.id]);
  useEffect(() => {
    if (busy) setFresh(false);
    else if (wasBusy.current && live) { setFresh(true); show(); }
    wasBusy.current = busy;
  }, [busy]);
  const src = chosen && `/clips/${s.id}/${chosen}${chosen === live?.name ? `?at=${f.replay!.at}` : ''}`;

  return (
    <section class="board" id={`problem-${f.id}`} aria-label={f.title}>
      <div class="board-words">
        <h2 class={f.title.length > 72 ? 'long' : ''}>{f.title}</h2>
        {f.status === 'fixed' && <p class="verdict">Fixed. {last?.note}</p>}
        {f.status === 'unsure' && <p class="verdict">Not sure any more. The new version changed this part, so please look yourself.</p>}
        {f.notAProblem && <p class="verdict">You said this is not a problem, so it is not counted.</p>}
        <p>{f.note}</p>
        <dl>
          <div><dt>Should happen</dt><dd>{f.expected}</dd></div>
          <div><dt>Where</dt><dd>{readable(f.cause)}</dd></div>
          <div><dt>Hint</dt><dd>{f.hint}</dd></div>
          {near && <div><dt>Most like it</dt><dd><a href={`#${near.s.id}/${near.f.id}`}>{near.s.student}: {near.f.title}</a></dd></div>}
          {f.teacherAdds && <div><dt>You add</dt><dd>{f.teacherAdds}</dd></div>}
        </dl>
        {f.question && (
          <div class="ask">
            <h3>Ask them this</h3>
            <p>{readable(f.question.ask)}</p>
            <div class="acts">
              <button class="key small" onClick={() => go(`talk/${s.id}/${f.id}`)}>Answer it out loud</button>
              <button class="key small" onClick={copyLink}>Copy link for {s.student}</button>
            </div>
            {linked && <p class="linked" role="status">{linked}</p>}
            {f.talk && <Said s={s} talk={f.talk} />}
            {f.question.because && <p class="because-note">I asked this because {f.question.because.from === 'planner' ? 'the planner wrote' : 'the listener heard'}: {f.question.because.text}</p>}
            <details><summary>What to listen for</summary><p>{f.question.listenFor}</p><p>AI wrote this from their code. If a student says something else, look before you judge.</p></details>
          </div>
        )}
        <div class="acts">
          <button class="key red" disabled={busy || s.state !== 'done'} onClick={again}><span class="cap">{busy ? <Spinner /> : <Play />}</span>{busy ? (f.replay?.state === 'waiting' ? 'Waiting for the lab' : 'Clicking in a clean lab') : 'Do these clicks again now'}</button>
          <button class="key glass" onClick={copy}>Copy note for student</button>
        </div>
        {!s.guest && <YourWord s={s} f={f} refresh={refresh} />}
        <p role="status" class="small">{said || (f.replay?.state === 'failed' ? f.replay.why : busy ? 'This takes about a minute. The new clip will play by itself.' : fresh ? 'Done. The new clip is called "Just now", and it is playing.' : '')}</p>
        {s.findings.length > 1 && <Ruler s={s} n={n} />}
      </div>
      <figure class="taped" ref={taped}>
        <span class="tape" aria-hidden="true" />
        <div class="photo" ref={screen}>{src && <video key={src} src={src} muted autoPlay={!calm} playsInline preload="auto" onClick={watchAgain} aria-label={`Clip: ${f.title}`} />}</div>
        <figcaption>
          <span>{s.student}, {projectName(s)}</span>
          <span class="takes">
            {takes.length > 1 && takes.map((t) => <button key={t.name} aria-pressed={t.name === chosen} aria-label={`${t.label}, ${TAKE[t.kind]}`} onClick={() => choose(t.name)}>{t.label}<Mark kind={t.kind} /></button>)}
            <button onClick={watchAgain}><Play />Play again</button>
            {document.fullscreenEnabled && <button onClick={() => void screen.current?.requestFullscreen()}>Full screen</button>}
          </span>
        </figcaption>
        {kept > 0 && <p class="kept">{kept === 1 ? 'Kept in Box' : `Kept in Box, versions 1 to ${kept}`}</p>}
      </figure>
      {f.origin && <Learned s={s} f={f} origin={f.origin} all={all} />}
      {f.looks.length > 1 && f.looks[0].sha !== f.looks.at(-1)!.sha && <Together s={s} f={f} refresh={refresh} />}
    </section>
  );
}

/** The teacher corrects Red Pen. What is written here is also in the class register in Box, and the other way round. */
function YourWord({ s, f, refresh }: { s: Submission; f: Finding; refresh: () => void }) {
  const [add, setAdd] = useState(f.teacherAdds ?? '');
  const [state, setState] = useState('');
  useEffect(() => setAdd(f.teacherAdds ?? ''), [f.id, f.teacherAdds]);
  const send = (no: boolean, words: string) => {
    const run = () => teacherSays(s.id, f.id, no, words).then(() => { setState(s.box ? `Saved. ${s.student}’s note in Box changes too.` : 'Saved in your class register.'); refresh(); });
    setState('');
    run().catch((e: Error) => { if (e instanceof NotAllowed) dispatchEvent(new CustomEvent('need-code', { detail: run })); else setState(e.message); });
  };
  return (
    <details class="your-word">
      <summary>Is Red Pen wrong, or do you want to add something?</summary>
      <form onSubmit={(e) => { e.preventDefault(); send(!!f.notAProblem, add.trim()); }}>
        <button type="button" class="key glass" onClick={() => send(!f.notAProblem, f.teacherAdds ?? '')}>{f.notAProblem ? 'It is a problem after all' : 'This is not a problem'}</button>
        <label for={`add-${f.id}`}>Your words for {s.student}</label>
        <textarea id={`add-${f.id}`} rows={2} maxLength={600} value={add} onInput={(e) => setAdd(e.currentTarget.value)} />
        <button class="key glass" disabled={add.trim() === (f.teacherAdds ?? '')}>Save my words</button>
      </form>
      <p role="status">{state || 'Only the teacher can do this. It is kept in the class register in Box, and you can write there too.'}</p>
    </details>
  );
}

/** Moves between this student's problems, like sliding along a ruler. */
function Ruler({ s, n }: { s: Submission; n: number }) {
  return (
    <nav class="ruler" aria-label="This student's problems">
      <p><b>{String(n + 1).padStart(2, '0')}</b> of {s.findings.length}</p>
      <ol>{s.findings.map((f, i) => <li key={f.id}><a href={`#${s.id}/${f.id}`} class={f.status} aria-current={i === n ? 'true' : undefined} aria-label={`Problem ${i + 1}, ${TAKE[f.status]}: ${f.title}`} onClick={(e) => { e.preventDefault(); go(`${s.id}/${f.id}`); }} /></li>)}</ol>
    </nav>
  );
}
