// Watching it work: the steps, what the lab sees now, and everything being tried.
import type { Submission, Try } from '../../desk/types.js';
import { Mark, Rule, Underline } from './Pen.js';
import { Spinner, Steps } from './Progress.js';
import { go } from './route.js';
import { likeIt, projectName, working } from './words.js';

const STATE: Record<Try['state'], string> = {
  next: 'Next', trying: 'Trying now', checking: 'Looking at what happened', broke: 'Broke', same: 'Same problem as one above', fine: 'Nothing wrong seen',
  redo: 'Its own clicks missed, so it tries another way', fixed: 'Fixed', unsure: 'Not sure',
};
const MARK: Partial<Record<Try['state'], 'broken' | 'fixed' | 'unsure'>> = { broke: 'broken', same: 'broken', fine: 'fixed', fixed: 'fixed', unsure: 'unsure' };

export function Watch({ s, all, ahead }: { s: Submission; all: Submission[]; ahead: number }) {
  /** The planner says where a break belongs while the tester is still filming the next one. */
  const like = (id?: string) => { const x = likeIt(all, s, s.findings.find((f) => f.id === id)); return x ? <small>The planner: most like {x.s.student}’s “{x.f.title}”</small> : null; };
  const done = !working(s);
  const first = s.findings[0];
  const shortName = s.student.length < 16 ? s.student.replace(/ /g, '\u00a0') : s.student; // keep a short name on one line
  return (
    <>
      <section class="watch">
        <div>
          <h1 class="smaller">{done ? 'Finished with' : s.state === 'waiting' ? 'Next up:' : 'Using'} {shortName}’s <Underline seed={5} long={projectName(s).length > 18}>{projectName(s)}.</Underline></h1>
          {s.state === 'failed' && <p class="stopped">Red Pen stopped. {s.why}</p>}
          <Steps s={s} ahead={ahead} />
          <div class="acts">
            {done && first && <button class="key" onClick={() => go(`${s.id}/${first.id}`)}>See what it found</button>}
            <button class="key plain" onClick={() => go('')}>Back to the class</button>
          </div>
        </div>
        <figure class="taped two">
          <span class="tape left" aria-hidden="true" /><span class="tape right" aria-hidden="true" />
          <div class="photo">{s.picture
            ? <img src={`/clips/${s.id}/now.jpg?at=${s.picture}`} alt="What the lab saw after the latest try" />
            : <div class="blank">{done ? 'No picture was kept' : <><Spinner /><p>{s.state === 'waiting' ? 'The lab is busy with another project' : 'Opening the project in the lab'}</p></>}</div>}</div>
          <figcaption>{done ? 'The last thing the lab saw' : s.picture ? 'What the lab saw a moment ago' : 'The picture appears here'}</figcaption>
        </figure>
      </section>
      <section class="tries">
        <h2>{done ? 'What it tried' : s.tries?.length ? 'What it is trying' : 'What it will try'}</h2>
        <Rule seed={4} />
        {s.tries?.length ? (
          <ol>{s.tries.map((t, i) => (
            <li key={i} class={t.state}>
              <span class="sign">{MARK[t.state] ? <Mark kind={MARK[t.state]!} seed={i + 2} /> : !done && (t.state === 'trying' || t.state === 'checking') ? <Spinner /> : null}</span>
              <p>{t.text}{t.memory && <small>Tried because it broke an earlier project</small>}{like(t.finding)}</p>
              <span class="state">{STATE[t.state]}</span>
            </li>
          ))}</ol>
        ) : done ? <p class="none">Nothing was tried.</p> : (
          <div class="none">
            <p>{s.state === 'waiting' ? 'The list starts when its turn comes.' : 'Red Pen is still reading the code. Its list appears here in a minute or two.'}</p>
            {[82, 64, 74].map((w) => <span key={w} class="ghost" style={{ width: `${w}%` }} />)}
          </div>
        )}
      </section>
    </>
  );
}
