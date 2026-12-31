// What Red Pen did by itself, read back from its own log, and what it remembers.
import { useEffect, useState } from 'preact/hooks';
import type { Report } from '../../desk/teacher.js';
import type { Submission } from '../../desk/types.js';
import { inBox, type InBox } from './api.js';
import { Underline } from './Pen.js';
import { go } from './route.js';
import { plural, readable } from './words.js';

const when = (at: string) => new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function Did({ r }: { r: Report }) {
  const [all, setAll] = useState(false);
  if (!r.did.length) return null;
  return (
    <section class="teach did">
      <h2>What I did <Underline seed={6}>for you</Underline></h2>
      <ul>{(all ? r.did : r.did.slice(0, 3)).map((d) => <li key={d.at + d.text}><p>{d.text}</p><time dateTime={d.at}>{when(d.at)}</time></li>)}</ul>
      <div class="acts">
        {r.did.length > 3 && <button class="key small" aria-expanded={all} onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${r.did.length}`}</button>}
        {r.lookedAt && <p class="soft">I last looked for new work on {when(r.lookedAt)}.{r.looks && r.looks.alone > 0 && ` In the last 24 hours I looked ${plural(r.looks.times, 'time')}, ${r.looks.alone} of them while nobody had this page open.`}</p>}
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
        <h2>I remember {plural(m.breaks, 'way')} <Underline seed={7}>to break a project.</Underline></h2>
        <div>
          <p>Every time a project breaks, I keep the clicks in Pinecone. When the next student’s project comes in, I look for the breaks that suit it by meaning, by words and by code, and try them.</p>
          <p>So far I tried {plural(m.tried, 'old break')} on a new project, and {m.brokeAgain === 1 ? '1 of them broke' : `${m.brokeAgain} of them broke`} it too.</p>
          {s && f && <button class="key" onClick={() => go(`${s.id}/${f.id}/learned`)}>See how one break led to another</button>}
        </div>
      </div>
    </section>
  );
}
/** The way in for anybody who wants to try answering. */
export function Listens({ r, all }: { r: Report; all: Submission[] }) {
  const first = all.find((s) => s.id === r.start?.id) ?? all.find((s) => s.findings.some((f) => f.question));
  const f = first?.findings.find((x) => x.talk) ?? first?.findings.find((x) => x.question);
  if (!first || !f?.question) return null;
  return (
    <section class="tries cheat">
      <div class="cheat-words">
        <h2>Do they understand <Underline seed={11}>their own code?</Underline></h2>
        <div>
          <p>A project can work without its student knowing why. So I ask one question about their own code, and they answer out loud, in their own words. Deepgram turns their voice into words, and I listen for the idea, never for their English.</p>
          <p>For {first.student}: “{readable(f.question.ask)}”</p>
          <button class="key" onClick={() => go(`talk/${first.id}/${f.id}`)}>Try answering it</button>
        </div>
      </div>
    </section>
  );
}

/** The teacher's Box, as it is now. A visitor can't open that folder, so its newest files are shown here. */
export function Files({ all }: { all: Submission[] }) {
  const [box, setBox] = useState<InBox | null>(null);
  const [open, setOpen] = useState<'first' | 'register' | 'lesson' | 'note'>('first');
  useEffect(() => { inBox().then(setBox, () => 0); }, [all.length]);
  if (!box?.first) return null;
  const sheet = box.register.map((r) => r.filter((_, j) => box.register.slice(1).some((x) => x[j]))); // no empty columns
  const tabs = [['first', 'Who to see first'], ['register', 'Class register'], ...(box.lesson ? [['lesson', 'Next lesson']] : []), ...(box.note ? [['note', `Note for ${box.note.student}`]] : [])] as [typeof open, string][];
  return (
    <section class="tries cheat in-box">
      <div class="cheat-words">
        <h2>I work out of <Underline seed={12}>your Box.</Underline></h2>
        <div>
          <p>Your assignments are there{box.asked.length ? `, such as “${box.asked[0]}”` : ''}, and each student has a folder with their clips. I read the assignment before I look at a project, and I leave these files when I’m done.</p>
          <p>If you correct me in the class register, I change what I told the student.</p>
          <p class="soft">{open === 'register' ? 'The same lines are in the spreadsheet in Box, with room for your words.' : `Read from Box on ${when(box.at)}`}</p>
        </div>
      </div>
      <div class="acts tabs">{tabs.map(([k, t]) => <button key={k} class="key small" aria-pressed={open === k} onClick={() => setOpen(k)}>{t}</button>)}</div>
      <div class="paper" tabIndex={0} role="region" aria-label={tabs.find(([k]) => k === open)?.[1]}>
        {open === 'register'
          ? <table><thead><tr>{sheet[0].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{sheet.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
          : <pre>{open === 'note' ? box.note!.text : open === 'lesson' ? box.lesson : box.first}</pre>}
      </div>
    </section>
  );
}
