// The cheating student: a button anyone may press, and what the cheat managed to do.
import { useState } from 'preact/hooks';
import type { Drill } from '../../desk/types.js';
import { startDrill } from './api.js';
import { Mark, Play, Rule, Underline } from './Pen.js';
import { Spinner } from './Progress.js';

const MARK = { stopped: 'fixed', 'got in': 'broken', 'not sure': 'unsure' } as const;
const SAYS = { stopped: 'Stopped', 'got in': 'It got in', 'not sure': 'Not sure' } as const;

export function Cheat({ d, refresh }: { d?: Drill; refresh: () => void }) {
  const [said, say] = useState('');
  const busy = d?.state === 'waiting' || d?.state === 'running';
  const press = () => { say(''); startDrill().then(refresh, (e: Error) => say(e.message)); };
  return (
    <section class="tries cheat">
      <div class="cheat-words">
        <h2>What if a student <Underline seed={12}>cheats?</Underline></h2>
        <div>
          <p>Student code runs on a computer of its own. Press the button, and a cheating project will really try to get out of it.</p>
          <button class="key" disabled={busy} onClick={press}><span class="cap">{busy ? <Spinner /> : <Play />}</span>{busy ? 'The cheat is trying' : 'Let a cheat try now'}</button>
          <p class="soft" role="status">{said || (busy ? `${d?.now ?? 'Waiting for the lab'}. This takes a minute or two.` : d?.state === 'failed' ? `Stopped: ${d.why}` : d?.state === 'done' ? `Last tried ${new Date(d.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : 'Not tried yet')}</p>
        </div>
      </div>
      {d && d.attempts.length > 0 && <><Rule seed={9} /><ol>{d.attempts.map((a, i) => (
        <li key={a.what}><span class="sign"><Mark kind={MARK[a.result]} seed={i + 3} /></span><p>{a.what}<small>{a.detail}</small></p><span class={`state ${MARK[a.result]}`}>{SAYS[a.result]}</span></li>
      ))}</ol></>}
    </section>
  );
}
