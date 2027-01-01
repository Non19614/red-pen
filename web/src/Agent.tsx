// What Red Pen did by itself, read back from its own log, and what it remembers.
import { useEffect, useState } from 'preact/hooks';
import type { Report } from '../../desk/teacher.js';
import type { Board, Diary, Submission } from '../../desk/types.js';
import { diary, inBox, messageBoard, type InBox } from './api.js';
import { Underline } from './Pen.js';
import { go } from './route.js';
import { plural, readable } from './words.js';

const when = (at: string) => new Date(at).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const WHY = { github: 'GitHub told me about new work', box: 'New work in Box', clock: 'Time for my 5-minute look', page: 'Somebody opened this page', start: 'I was started again' } as const;
const long = (s: number) => (s < 90 ? `${s} seconds` : s < 5400 ? `${Math.round(s / 60)} minutes` : `${(s / 3600).toFixed(1)} hours`);
/** The Sprite's own diary: each time it woke, and why. */
function Woke() {
  const [d, set] = useState<Diary | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { diary().then(set, () => 0); }, []);
  const sleeps = d?.wakes.filter((w) => w.slept > 0) ?? [];
  if (!d || !sleeps.length) return null;
  return (
    <div class="woke">
      <p class="soft">In the last 24 hours I woke up {plural(d.day.times, 'time')} and slept {long(d.day.slept)}. Asleep, I use no computer time.</p>
      <button class="key small" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close my diary' : 'Why did I wake up?'}</button>
      {open && <ul>{sleeps.slice(0, 12).map((w, i) => <li key={w.at}><p>{WHY[w.why]}, after {long(w.slept)} asleep. {w.did.length ? `${w.did.join('. ')}.` : i ? 'Nothing new, so I went back to sleep.' : ''}</p><time dateTime={w.at}>{when(w.at)}</time></li>)}</ul>}
    </div>
  );
}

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
      <Woke />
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
const WHO = { tester: 'The tester', listener: 'The listener', planner: 'The planner' } as const;
/** What the three agents write to each other. */
export function Messages() {
  const [b, set] = useState<Board | null>(null);
  useEffect(() => { messageBoard().then(set, () => 0); }, []);
  if (!b?.posted.length) return null;
  const u = b.used[0];
  return (
    <section class="teach board-notes">
      <h2>We leave each other <Underline seed={14}>messages</Underline></h2>
      <p class="soft">I am three agents. Each one pins what it learned on a message board in Pinecone, in its own slice, and searches what the others wrote.</p>
      <div class="pins">{(['tester', 'listener', 'planner'] as const).map((a) => {
        const m = b.posted.find((x) => x.from === a);
        return m && <div key={a}><h3>{WHO[a]}</h3><p>{m.text}</p><time class="soft" dateTime={m.at}>{when(m.at)}</time></div>;
      })}</div>
      {u && <p>{WHO[u.by]} read a message from {WHO[u.from].toLowerCase()}, and asked a student: “{readable(u.for)}”</p>}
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
  const [open, setOpen] = useState<'first' | 'register' | 'lesson' | 'note' | 'between'>('first');
  useEffect(() => { inBox().then(setBox, () => 0); }, [all.length]);
  if (!box?.first) return null;
  const sheet = box.register.map((r) => r.filter((_, j) => box.register.slice(1).some((x) => x[j]))); // no empty columns
  const tabs = [['first', 'Who to see first'], ['register', 'Class register'], ...(box.lesson ? [['lesson', 'Next lesson']] : []), ...(box.note ? [['note', `Note for ${box.note.student}`]] : []), ...(box.between ? [['between', 'Two agents at work']] : [])] as [typeof open, string][];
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
        {open === 'between' && box.between ? <div class="between">
          <h3>The tester left this</h3><ul>{box.between.saw.map((t) => <li key={t}>{t}</li>)}</ul>
          <h3>The note-writer read it, and wrote</h3><p>{box.between.draft}</p>
          <h3>The tester read that, and said</h3><p>{box.between.said}</p>
        </div> : open === 'register'
          ? <table><thead><tr>{sheet[0].map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{sheet.slice(1).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table>
          : <pre>{open === 'note' ? box.note!.text : open === 'lesson' ? box.lesson : box.first}</pre>}
      </div>
    </section>
  );
}
