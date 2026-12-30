// What Red Pen did by itself, read back from its own log, and what it remembers.
import { useState } from 'preact/hooks';
import type { Report } from '../../desk/teacher.js';
import type { Submission } from '../../desk/types.js';
import { Underline } from './Pen.js';
import { go } from './route.js';
import { plural } from './words.js';

const when = (at: string) => new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function Did({ r }: { r: Report }) {
  const [all, setAll] = useState(false);
  if (!r.did.length) return null;
  return (
    <section class="teach did">
      <h2>What I did <Underline seed={6}>for you</Underline></h2>
      <ul>{(all ? r.did : r.did.slice(0, 3)).map((d) => <li key={d.at + d.id}><p>{d.text}</p><time dateTime={d.at}>{when(d.at)}</time></li>)}</ul>
      <div class="acts">
        {r.did.length > 3 && <button class="key small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${r.did.length}`}</button>}
        {r.lookedAt && <p class="soft">I last looked for new work on {when(r.lookedAt)}.</p>}
      </div>
    </section>
  );
}
export function Remembers({ r, all }: { r: Report; all: Submission[] }) {
  const m = r.memory;
  if (!m.breaks) return null;
  const s = all.find((x) => x.findings.some((f) => f.origin));
  const f = s?.findings.find((x) => x.origin);
  return (
    <section class="tries cheat">
      <div class="cheat-words">
        <h2>I remember <Underline seed={7}>{plural(m.breaks, 'way')} to break a project.</Underline></h2>
        <div>
          <p>Every time a project breaks, I keep the clicks in Pinecone. When the next student’s project comes in, I look for the breaks that suit it by meaning, by words and by code, and try them.</p>
          <p>So far I tried {plural(m.tried, 'old break')} on a new project, and {m.brokeAgain === 1 ? '1 of them broke' : `${m.brokeAgain} of them broke`} it too.</p>
          {s && f && <button class="key" onClick={() => go(`${s.id}/${f.id}/learned`)}>See how one break led to another</button>}
        </div>
      </div>
    </section>
  );
}
