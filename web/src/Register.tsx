// The class page: one line for each student, marked in red pen.
import { useEffect, useRef } from 'preact/hooks';
import type { Shared } from '../../desk/class.js';
import type { Submission } from '../../desk/types.js';
import { Curl, Mark, Rule, Underline } from './Pen.js';
import { Problem } from './Problem.js';
import { Spinner, doing } from './Progress.js';
import { go } from './route.js';
import { breakIn, plural, projectName, stateOf, toFix, working } from './words.js';

const SAYS = { broken: 'still broken', fixed: 'fixed', unsure: 'not sure' } as const;

export function Register({ all, shared, open, refresh, again }: { all: Submission[]; shared: Shared[]; open: string[]; refresh: () => void; again: (id: string) => void }) {
  const together = shared.filter((m) => m.students.length > 1);
  return (
    <>
      <Opening all={all} first={showFirst(all, shared)} quiet={open.length > 0} />
      <section class="class" aria-label="Class">
        <Rule seed={2} />
        {all.map((s, i) => <Student key={s.id} all={all} n={all.length - i} s={s} open={open[0] === s.id ? open[1] : undefined} refresh={refresh} again={again} />)}
      </section>
      {together.length > 0 && (
        <section class="teach">
          <h2>Worth teaching <Underline seed={8}>the whole class</Underline></h2>
          <ul>{together.map((m) => <li key={m.mistake}><strong>{m.mistake}</strong><span>{plural(m.students.length, 'student')}: {m.students.join(', ')}</span></li>)}</ul>
        </section>
      )}
    </>
  );
}

/** The clip a visitor sees first: a real one, of the mistake most students share. */
function showFirst(all: Submission[], shared: Shared[]): { s: Submission; f: Submission['findings'][number]; clip: string } | undefined {
  for (const e of shared.flatMap((m) => m.examples)) {
    const s = all.find((x) => x.id === e.submission);
    const f = s?.findings.find((x) => x.id === e.finding);
    const clip = f?.looks.find((l) => l.status === 'broken' && l.clip)?.clip;
    if (s && f && clip) return { s, f, clip };
  }
  return undefined;
}

function Opening({ all, first, quiet }: { all: Submission[]; first: ReturnType<typeof showFirst>; quiet: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Half speed, so the clicks can be followed. It stops while a problem is open, so only one clip plays at a time.
  useEffect(() => { const v = video.current; if (!v) return; v.playbackRate = 0.5; if (quiet || calm) v.pause(); else void v.play().catch(() => 0); }, [quiet, first?.clip]);
  const need = all.filter((s) => !working(s) && (toFix(s) || s.unfilmed.length || s.state === 'failed')).length;
  const marked = all.filter((s) => s.tried !== undefined).length;
  return (
    <section class={`opening-words ${first ? 'with-clip' : ''}`}>
      <div class="opening-left">
        <h1>{all.length ? <>{plural(marked, 'project')} marked. <Underline>{need ? `${need} need${need === 1 ? 's' : ''} you.` : 'All fixed.'}</Underline></> : <>Watch your students’ projects <Underline>break.</Underline></>}</h1>
        <div>
          <p>Red Pen uses each project like a real person until something breaks, then films it for you.</p>
          <p class="hint"><Curl up={!all.length} />{all.length ? 'Press a mark to watch it happen' : 'Add a name and a GitHub link above'}</p>
        </div>
      </div>
      {first && (
        <a class="taped first-clip" href={`#${first.s.id}/${first.f.id}`} aria-label={`Open this problem: ${first.f.title}`}>
          <span class="tape" aria-hidden="true" />
          <span class="photo"><video ref={video} src={`/clips/${first.s.id}/${first.clip}`} muted loop playsInline preload="auto" /></span>
          <span class="first-words"><Mark kind={first.f.status} /><span>{first.f.title}<small>{first.s.student}, {projectName(first.s)}. Half speed.</small></span></span>
        </a>
      )}
    </section>
  );
}

function Student({ s, all, n, open, refresh, again }: { s: Submission; all: Submission[]; n: number; open?: string; refresh: () => void; again: (id: string) => void }) {
  const state = stateOf(s);
  const finding = s.findings.find((f) => f.id === open);
  const changed = s.findings.find((f) => f.status === 'fixed' && f.looks.length > 1);
  const learned = s.findings.find((f) => f.origin);
  const from = learned && breakIn(all, learned.origin!.id)?.s.student;
  return (
    <article>
      <div class="line">
        <h3>{s.student}</h3>
        {s.box ? <span class="work">{projectName(s)}</span> : <a class="work" href={`https://github.com/${s.repo}${s.tried === undefined ? '' : `/tree/${s.sha}`}`} target="_blank" rel="noreferrer">{projectName(s)}</a>}
        <div class="marks">
          {s.findings.map((f, i) => (
            <button key={f.id} aria-expanded={f.id === open} aria-label={`Problem ${i + 1}, ${SAYS[f.status]}: ${f.title}`} title={f.title} onClick={() => go(f.id === open ? '' : `${s.id}/${f.id}`)}><Mark kind={f.status} seed={i + 1} /></button>
          ))}
          {!working(s) && changed && <button class="key small" onClick={() => go(`${s.id}/${changed.id}/together`)}>Before and after</button>}
          {!working(s) && learned && from && <button class="key small" onClick={() => go(`${s.id}/${learned.id}/learned`)}>Learned from {from}</button>}
          {working(s) && <><span class="busy"><Spinner />{doing(s)}</span><button class="key small" onClick={() => go(`watch/${s.id}`)}>Watch live</button></>}
          {s.state === 'failed' && <><span class="why">{s.why}</span><button class="key small" onClick={() => again(s.id)}>Try again</button></>}
          {s.state === 'done' && !s.findings.length && (s.unfilmed.length
            ? <details class="aside"><summary>Saw {plural(s.unfilmed.length, 'problem')} it could not film</summary><ul>{s.unfilmed.map((u) => <li key={u}>{u}</li>)}</ul></details>
            : <span class="aside">Tried {plural(s.tried ?? 0, 'thing')}</span>)}
        </div>
        <span class={`now ${state.tone}`}>{state.text}</span>
      </div>
      {finding ? <Problem key={finding.id} s={s} f={finding} all={all} refresh={refresh} /> : <Rule seed={n + 3} />}
    </article>
  );
}
