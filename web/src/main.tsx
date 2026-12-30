import { render } from 'preact';
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import type { Shared } from '../../desk/class.js';
import type { Report } from '../../desk/teacher.js';
import type { Drill, Submission } from '../../desk/types.js';
import { NotAllowed, addWork, checkCode, getClass, type Code, markAgain, teacherCode } from './api.js';
import { Nib, Play } from './Pen.js';
import { Remembers } from './Agent.js';
import { Cheat } from './Cheat.js';
import { HandIn } from './HandIn.js';
import { Register } from './Register.js';
import { Spinner, doing } from './Progress.js';
import { go, useRoute } from './route.js';
import { Watch } from './Watch.js';
import { plural, working } from './words.js';
import './style.css';

function App() {
  const [data, setData] = useState<{ all: Submission[]; shared: Shared[]; drill?: Drill; box: boolean; report: Report }>();
  const [lost, setLost] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState<() => void>(); // what to do once the teacher code is known
  const [said, say] = useState('');
  const [code, setCode] = useState<Code>();
  const askCode = () => { if (teacherCode.get()) checkCode().then(setCode, () => 0); };
  useEffect(askCode, []);
  const route = useRoute();

  const refresh = useCallback(() => getClass().then(([all, shared, drill, box, report]) => { setData({ all, shared, drill: drill ?? undefined, box: box.on, report }); setLost(false); }, () => setLost(true)), []);
  const busy = data?.drill?.state === 'waiting' || data?.drill?.state === 'running' || data?.all.some((s) => working(s) || s.findings.some((f) => [f.replay?.state, f.together?.state].some((x) => x === 'waiting' || x === 'running')));
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { const t = setInterval(refresh, busy ? 1500 : 15_000); return () => clearInterval(t); }, [refresh, busy]);

  /** Does something only the teacher may do, and asks for the code if it is needed. */
  const asTeacher = (act: () => Promise<Submission>) => {
    say('');
    const run = () => { setSending(true); return act().finally(() => { setSending(false); askCode(); }).then((s) => { setWait(undefined); void refresh(); go(`watch/${s.id}`); }, (e: Error) => { if (e instanceof NotAllowed) setWait(() => run); else { setWait(undefined); say(e.message); } }); };
    void run();
  };
  const watched = route[0] === 'watch' ? data?.all.find((s) => s.id === route[1]) : undefined;
  const running = data?.all.find((s) => s.state === 'marking');
  const tab = running ? `${doing(running)} | Red Pen` : 'Red Pen';
  useEffect(() => { document.title = tab; }, [tab]);

  return (
    <div class="wrap">
      <header class="top">
        <a class="name" href="#"><Nib />Red Pen</a>
        <Add said={said} code={code} sending={sending} send={(student, link) => asTeacher(() => addWork(student, link))} />
      </header>
      <main>
        {lost && <p class="under problem-text" role="status">Red Pen cannot be reached right now. Trying again.</p>}
        {!data ? !lost && <p class="opening" role="status"><Spinner />Opening the register</p>
          : watched ? <Watch s={watched} ahead={data.all.filter((s) => s.id !== watched.id && (s.state === 'marking' || (s.state === 'waiting' && s.addedAt < watched.addedAt))).length} />
          : <Register all={data.all} shared={data.shared} report={data.report} open={route} refresh={refresh} again={(id) => asTeacher(() => markAgain(id))} />}
        {data && !watched && <Remembers r={data.report} all={data.all} />}
        {data?.box && !watched && <HandIn refresh={refresh} />}
        {data && !watched && <Cheat d={data.drill} refresh={refresh} />}
      </main>
      <footer class="places">
        <p><strong>The desk</strong> holds the keys. It never runs student code.</p>
        <p><strong>The lab</strong> runs student code. It has no keys and is wiped each time.</p>
        <p><strong>The projects</strong> are public beginner projects from GitHub, some in an older version. Their authors may have improved them since. Student 7’s second version is not the author’s: it was changed to test handing in through Box.</p>
      </footer>
      {wait && <CodeDialog again={wait} close={() => setWait(undefined)} />}
    </div>
  );
}

function Add({ said, code, sending, send }: { said: string; code?: Code; sending: boolean; send: (student: string, link: string) => void }) {
  const [open, setOpen] = useState(false); // on a phone the form stays folded, so the class comes first
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget as HTMLFormElement);
    send(String(f.get('student')), String(f.get('link')));
    setOpen(false);
  };
  return (
    <>
    <button class="key small open-add" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Add student work'}</button>
    <form class={`add ${open || said ? '' : 'closed'}`} onSubmit={submit}>
      <label class="field who">Student <input name="student" required maxLength={60} autoComplete="off" placeholder="Name" /></label>
      <label class="field where">GitHub link <input name="link" required autoComplete="off" spellcheck={false} placeholder="github.com/name/project" /></label>
      <button class="key" disabled={sending}><span class="cap">{sending ? <Spinner /> : <Play />}</span>{sending ? 'Sending' : 'Mark it'}</button>
      {said && <p class="problem-text" role="alert">{said}</p>}
      {!said && code?.who === 'judge' && <p class="judge-left" role="status">{code.left ? `Your judge code works. You can have ${plural(code.left, 'more project', 'more projects')} marked.` : 'You have used your judge projects. Every clip and every button below still works.'}</p>}
    </form>
    </>
  );
}

function CodeDialog({ again, close }: { again: () => void; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [tried, setTried] = useState(teacherCode.get() !== '');
  useEffect(() => box.current?.showModal(), []);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    teacherCode.set(String(new FormData(e.currentTarget as HTMLFormElement).get('code')).trim());
    setTried(true);
    again();
  };
  return (
    <dialog ref={box} onClose={close} aria-labelledby="code-title">
      <form onSubmit={submit}>
        <h2 id="code-title">Adding work needs a code</h2>
        <p>Judges: your code is in the Hack-mas submission. It marks 2 projects for each of you. Without a code, you can still open every clip and do its clicks again.</p>
        <label class="field">Teacher or judge code <input name="code" type="password" required autoComplete="current-password" /></label>
        {tried && <p class="problem-text" role="alert">That code is not right.</p>}
        <div class="acts"><button class="key">Continue</button><button type="button" class="key plain" onClick={() => box.current?.close()}>Not now</button></div>
      </form>
    </dialog>
  );
}

render(<App />, document.getElementById('app')!);
