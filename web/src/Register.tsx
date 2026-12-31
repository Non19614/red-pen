// The class page: one line for each student, marked in red pen.
import { useEffect, useRef } from 'preact/hooks';
import type { Shared } from '../../desk/class.js';
import type { Report } from '../../desk/teacher.js';
import type { Finding, Submission } from '../../desk/types.js';
import { Did } from './Agent.js';
import { Asked, met } from './Asked.js';
import { Curl, Mark, Rule, Underline } from './Pen.js';
import { Problem } from './Problem.js';
import { Spinner, doing } from './Progress.js';
import { Aloud, NextLesson } from './Lesson.js';
import { go } from './route.js';
import { breakIn, plural, projectName, stateOf, toFix, working } from './words.js';

const SAYS = { broken: 'still broken', fixed: 'fixed', unsure: 'not sure' } as const;

export function Register({ all, shared, report, talk, open, refresh, again }: { talk: boolean; all: Submission[]; shared: Shared[]; report: Report; open: string[]; refresh: () => void; again: (id: string) => void }) {
  const together = shared.filter((m) => m.students.length > 1);
  return (
    <>
      <Opening all={all} report={report} talk={talk} quiet={open.length > 0} />
      <section class="class" aria-label="Class">
        <Rule seed={2} />
        {all.map((s, i) => <Student key={s.id} all={all} n={all.length - i} s={s} open={open[0] === s.id ? open[1] : undefined} refresh={refresh} again={again} />)}
      </section>
      <Did r={report} />
      {together.length > 0 && (
        <section class="teach">
          <h2>Worth teaching <Underline seed={8}>the whole class</Underline></h2>
          <ul>{together.map((m) => <li key={m.mistake}><strong>{m.mistake}</strong><span>{plural(m.students.length, 'student')}: {m.students.join(', ')}</span></li>)}</ul>
        </section>
      )}
      <NextLesson talk={talk} />
    </>
  );
}

/** The clip beside the opening words: the problem Red Pen would open first for the student it says to start with. */
function showFirst(all: Submission[], r: Report): { s: Submission; f: Finding; clip: string } | undefined {
  const s = all.find((x) => x.id === r.start?.id);
  const f = s?.findings.find((x) => x.id === r.start?.finding);
  const again = f?.status === 'broken' && f.replay?.state === 'done' ? f.replay.clip : undefined; // the newest filming of the same clicks
  const clip = again ?? f?.looks.filter((l) => l.status === 'broken' && l.clip).at(-1)?.clip;
  return s && f && clip ? { s, f, clip } : undefined;
}

function Opening({ all, report: r, talk, quiet }: { all: Submission[]; report: Report; talk: boolean; quiet: boolean }) {
  const first = showFirst(all, r);
  const video = useRef<HTMLVideoElement>(null);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Half speed, so the clicks can be followed. It stops while a problem is open, so only one clip plays at a time.
  useEffect(() => { const v = video.current; if (!v) return; v.playbackRate = 0.5; if (quiet || calm) v.pause(); else void v.play().catch(() => 0); }, [quiet, first?.clip]);
  const marked = all.filter((s) => s.tried !== undefined && !s.guest).length;
  return (
    <section class={`opening-words ${first ? 'with-clip' : ''}`}>
      <div class="opening-left">
        <h1>{r.start ? <>{r.teacher}, start with <Underline>{r.start.student.replace(/ /g, '\u00a0')}.</Underline></> : marked ? <>{r.teacher}, nobody <Underline>needs you.</Underline></> : <>Watch your students’ projects <Underline>break.</Underline></>}</h1>
        <div>
          <p>Red Pen is {r.teacher}’s own agent for teaching code. It uses each student’s project like a real person until it breaks, films it, and says who needs help first.</p>
          {r.start && <div class="because"><h2>Why {r.start.student}?</h2><ul>{r.start.why.map((w) => <li key={w}>{w}</li>)}</ul></div>}
          {talk && r.start && <Aloud src="/say/first.mp3">Read this to me</Aloud>}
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
            <button key={f.id} aria-expanded={f.id === open} aria-label={`Problem ${i + 1}, ${f.notAProblem ? 'you said it is not a problem' : SAYS[f.status]}: ${f.title}`} title={f.title} onClick={() => go(f.id === open ? '' : `${s.id}/${f.id}`)}><Mark kind={f.notAProblem ? 'unsure' : f.status} seed={i + 1} /></button>
          ))}
          {!working(s) && s.asked?.length ? <button class="key small" aria-expanded={open === 'asked'} onClick={() => go(open === 'asked' ? '' : `${s.id}/asked`)}>You asked: {met(s)} of {s.asked.length} work</button> : null}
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
      {open === 'asked' && s.asked?.length ? <Asked s={s} /> : finding ? <Problem key={finding.id} s={s} f={finding} all={all} refresh={refresh} /> : <Rule seed={n + 3} />}
    </article>
  );
}
