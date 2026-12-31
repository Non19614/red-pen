// The student's side: they see what broke, hear one question about their own code, and answer it out loud or by typing.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Finding, Reply, Submission, Talk } from '../../desk/types.js';
import { answerQuestion } from './api.js';
import { Mark, Play, Underline } from './Pen.js';
import { Spinner } from './Progress.js';
import { go } from './route.js';
import { projectName, readable } from './words.js';

const MOST = 90; // seconds
const TEACHER = { explained: 'Explained it', partly: 'Explained part of it', 'not yet': 'Not yet' } as const;
const SIGN = { explained: 'fixed', partly: 'unsure', 'not yet': 'broken' } as const;

/** Records until it is stopped, and tells how loud it is so a quiet microphone is noticed. */
function useMic(done: (sound: Blob) => void) {
  const [on, setOn] = useState(false);
  const [time, setTime] = useState(0);
  const [loud, setLoud] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [why, setWhy] = useState('');
  const rec = useRef<{ stop: (keep: boolean) => void }>();
  useEffect(() => () => rec.current?.stop(false), []);
  const start = async () => {
    setWhy('');
    if (!navigator.mediaDevices || typeof MediaRecorder === 'undefined') { setWhy('This browser cannot record. You can type your answer below.'); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { setWhy('I cannot use the microphone. Allow it in your browser, or type your answer below.'); return; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48_000 } : undefined);
    const parts: Blob[] = [];
    const sound = new AudioContext();
    const ear = sound.createAnalyser();
    sound.createMediaStreamSource(stream).connect(ear);
    const waves = new Uint8Array(ear.fftSize);
    const from = Date.now();
    let heard = from; // a pause between words is not silence
    let keep = true;
    const tick = setInterval(() => {
      ear.getByteTimeDomainData(waves);
      const level = Math.min(1, Math.max(...waves.map((w) => Math.abs(w - 128))) / 60);
      if (level >= 0.03) heard = Date.now();
      setLoud(level);
      setQuiet(Date.now() - heard > 3000);
      const s = Math.floor((Date.now() - from) / 1000);
      setTime(s);
      if (s >= MOST) stop(true);
    }, 100);
    const stop = (k: boolean) => { keep = k; if (r.state !== 'inactive') r.stop(); };
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      clearInterval(tick);
      stream.getTracks().forEach((t) => t.stop());
      void sound.close();
      setOn(false);
      if (keep) done(new Blob(parts, { type: r.mimeType || 'audio/webm' }));
    };
    rec.current = { stop };
    setTime(0);
    setQuiet(false);
    r.start(1000);
    setOn(true);
  };
  return { on, time, loud, quiet, why, start, stop: () => rec.current?.stop(true) };
}

export function TalkPage({ s, f, mic, link, refresh }: { s: Submission; f: Finding; mic: boolean; link?: string; refresh: () => void }) {
  // A student who comes back after the first answer carries on with the second question.
  const kept = link && f.talk?.turns.length === 1 ? f.talk.turns[0] : undefined;
  const [replies, setReplies] = useState<Reply[]>(kept?.next ? [{ turn: { ...kept, missed: undefined }, done: false }] : []);
  const [thinking, setThinking] = useState(false);
  const [bad, setBad] = useState('');
  const [text, setText] = useState('');
  const player = useRef<HTMLAudioElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const last = replies.at(-1);
  const ask = (!last?.done && last?.turn.next) || f.question!.ask;
  const say = (src: string) => { const p = player.current; if (!p) return; p.src = src; p.play().catch(() => 0); };
  const hearQuestion = () => say(last?.sound ?? `/say/${s.id}/${f.id}/question.mp3`);
  const send = (given: Blob | string) => {
    setBad('');
    setThinking(true);
    answerQuestion(s.id, f.id, given, link).then((r) => {
      setReplies((old) => [...old, r]);
      setText('');
      if (r.sound) say(r.sound);
      refresh();
      top.current?.scrollIntoView({ block: 'nearest' });
    }, (e: Error) => setBad(e.message)).finally(() => setThinking(false));
  };
  useEffect(() => { scrollTo(0, 0); }, []); // the button that leads here is far down the class page
  const m = useMic(send);
  const speak = () => { player.current?.pause(); void m.start(); };
  const over = last?.done;
  const clip = f.looks.filter((l) => l.clip && l.status === 'broken').at(-1)?.clip;
  const waiting = thinking || m.on;

  return (
    <section class="watch talk">
      <div ref={top}>
        <h1 class="smaller">{link ? <>{s.student}, tell me <Underline>about your code.</Underline></> : <>Answer a question <Underline>out loud.</Underline></>}</h1>
        <p class="lead">{link ? 'There is no grade. Say it in your own words. Your English does not matter, only the idea.' : `This is what ${s.student} gets. Try it yourself: your answer is not saved on their work.`}</p>
        <audio ref={player} />
        <div aria-live="polite">{last && <Result r={last} mine={!!link} second={replies.length > 1} />}</div>
        {!over && (
          <div class="ask question">
            <h2>{last ? 'One more question' : 'The question'}</h2>
            <p>{readable(ask)}</p>
            <div class="acts">
              {mic && (m.on
                ? <button class="key" onClick={m.stop}><span class="cap"><i class="square" /></span>Stop, I am done</button>
                : <button class="key" disabled={waiting} onClick={speak}><span class="cap">{thinking ? <Spinner /> : <Mic />}</span>{thinking ? 'Thinking about it' : 'Answer out loud'}</button>)}
              {mic && (!last || last.sound) && <button class="key small" disabled={waiting} onClick={hearQuestion}>Hear the question</button>}
            </div>
            {m.on && <div class="hearing" role="status"><span class="loud"><i style={{ width: `${Math.round(m.loud * 100)}%` }} /></span><span>{m.quiet ? 'I cannot hear you' : 'I am listening'}, {m.time} of {MOST} seconds</span></div>}
            {(bad || m.why) && <p class="problem-text" role="alert">{bad || m.why}</p>}
            <details open={!mic}>
              <summary>I would rather type</summary>
              <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) send(text.trim()); }}>
                <textarea aria-label="Your answer" rows={3} maxLength={2000} value={text} onInput={(e) => setText(e.currentTarget.value)} />
                <button class="key small" disabled={waiting || !text.trim()}>Send</button>
              </form>
            </details>
          </div>
        )}
        {mic && <p class="soft private">Deepgram turns your voice into words. Red Pen keeps the words, not the recording.</p>}
        <div class="acts after">
          {over && !link && <button class="key" onClick={() => { setReplies([]); setBad(''); }}>Try another answer</button>}
          {!link && <button class="key small" onClick={() => go(`${s.id}/${f.id}`)}>Back to the problem</button>}
        </div>
      </div>
      <figure class="taped">
        <span class="tape" aria-hidden="true" />
        <div class="photo">{clip && <video src={`/clips/${s.id}/${clip}`} controls muted playsInline preload="metadata" aria-label={`Clip: ${f.title}`} />}</div>
        <figcaption><span>{f.title}</span></figcaption>
        <p class="kept">{projectName(s)}. It should do this: {f.expected}</p>
        {mic && <button class="key small" disabled={waiting} onClick={() => say(`/say/${s.id}/${f.id}/problem.mp3`)}><Play />Read this to me</button>}
      </figure>
    </section>
  );
}

function Result({ r, mine, second }: { r: Reply; mine: boolean; second: boolean }) {
  const t = r.turn;
  const words = t.level === 'explained' ? 'You explained it.' : !r.done ? (t.level === 'partly' ? 'Part of it is there.' : 'Not there yet.') : second ? 'Thank you. Your teacher can go through the rest with you.' : t.level === 'partly' ? 'Part of it is there.' : 'Not there yet.';
  return (
    <div class="result">
      <h2><Mark kind={SIGN[t.level]} />{words}</h2>
      <p>{t.typed ? 'You wrote' : 'I heard'}: “{t.said}”</p>
      {!mine && <div class="for-teacher"><h3>What the teacher sees</h3><p><b>{TEACHER[t.level]}.</b> {t.quote && <>In their words: “{t.quote}” </>}{t.missed && <>Still missing: {t.missed}</>}</p></div>}
    </div>
  );
}

/** What the teacher sees under the question. */
export function Said({ s, talk }: { s: Submission; talk: Talk }) {
  const last = talk.turns.at(-1)!;
  return (
    <div class="said">
      <h4><Mark kind={SIGN[talk.level]} />{s.student}: {TEACHER[talk.level].toLowerCase()}</h4>
      {last.quote && <blockquote>“{last.quote}”</blockquote>}
      {last.missed && <p>Still missing: {last.missed}</p>}
      <details>
        <summary>Everything they said</summary>
        {talk.turns.map((t) => <div key={t.ask}><p><b>{readable(t.ask)}</b></p><p>{t.said}{t.typed ? ' (typed)' : ''}</p></div>)}
        <p>AI listened to the idea, not the English. Read it yourself before you decide anything.</p>
      </details>
    </div>
  );
}
const Mic = () => <svg viewBox="0 0 14 18" width="13" height="17" aria-hidden="true"><rect x="4" y="1" width="6" height="10" rx="3" fill="currentColor" /><path d="M1.5 8.5a5.5 5.5 0 0 0 11 0M7 14v3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg>;
