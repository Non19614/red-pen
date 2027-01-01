// Red Pen's front desk: takes GitHub links, marks them one at a time, watches for new versions, and serves the teacher's page.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import path from 'node:path';
import { enoughFor, giveBack, isStudent, judgeLeft, studentKey, takeJudgeUse, visitor, whoIs, type Who } from './access.js';
import { LIMIT, spent } from './ai.js';
import { heldAwake, lease } from './awake.js';
import { sharedMistakes } from './class.js';
import { did, diaryFor, justWoke, tick, woke } from './diary.js';
import { drill, lastDrill, saveDrill } from './drill.js';
import { latest as newestOnGitHub, readLink } from './github.js';
import { answer, isOn, lookInBox, toExplain } from './handin.js';
import { lastDay, looked, pageUsed } from './looks.js';
import { work as between } from './between.js';
import { boxView, lookAtBox } from './box-view.js';
import { fromGitHub, fromSchedule, hooksOn, pushed } from './hook.js';
import * as lesson from './lesson.js';
import { mark } from './mark.js';
import * as register from './register.js';
import { recheck } from './recheck.js';
import * as box from './box.js';
import { forPage } from './board.js';
import { aloud as reportAloud, inWords, report } from './teacher.js';
import { replay } from './replay.js';
import { cleanLab } from './reset.js';
import { all, load, note, readClip, save, slug, stage } from './store.js';
import { answerTo, withTalks } from './talk.js';
import { together, versions } from './together.js';
import type { Submission } from './types.js';
import { canTalk, said, speak } from './voice.js';
import { latest } from './work.js';

const PORT = Number(process.env.PORT ?? 8080);
const PAGE = process.env.PAGE_DIR ?? '../page';
const REPLAYS_AN_HOUR = Number(process.env.REPLAYS_AN_HOUR ?? 30);
const WATCH_MINUTES = Number(process.env.WATCH_MINUTES ?? 5);

// One project at a time: there is one lab.
const DRILL = '*drill';
const waiting: string[] = [];
let working = false;
function queue(id: string): void {
  if (!waiting.includes(id)) waiting.push(id);
  void work();
}
async function work(): Promise<void> {
  if (working) return;
  working = true;
  // Nobody has to have the page open: the lease keeps this Sprite awake until the last project is done.
  await heldAwake(async () => {
    for (let id = waiting.shift(); id; id = waiting.shift()) {
      if (id === DRILL) { await drill(); did('Let a cheating project try to get out'); continue; }
      const [submission, finding, both] = id.split('/');
      const s = load(submission);
      if (!s) continue;
      await (both ? together(s, finding) : finding ? replay(s, finding) : handle(s));
      did(both ? `Ran ${s.student}'s old and new version side by side` : finding ? `Did the clicks of one of ${s.student}'s problems again` : s.state === 'done' ? `Marked ${s.student}'s project: ${s.findings.filter((f) => f.status !== 'fixed').length} to fix, ${s.findings.filter((f) => f.status === 'fixed').length} fixed` : `Could not finish ${s.student}'s project`);
    }
  });
  working = false;
}
/** Which judge sent a project, until it is done. Not kept with the project, because everybody can read that. */
const sentBy = new Map<string, string>();
async function handle(s: Submission): Promise<void> {
  const paid = spent();
  const before = s.sha;
  const marked = s.tried !== undefined;
  s.state = 'marking';
  s.why = undefined;
  s.progress = undefined;
  s.picture = undefined;
  s.tries = [];
  stage(s, 'cleaning');
  try {
    if (await cleanLab()) note(s, 'Opened a clean lab');
    const sha = await latest(s);
    if (marked) await recheck(s, sha);
    else {
      Object.assign(s, { sha, findings: [], unfilmed: [] });
      await mark(s, sharedMistakes(all()).map((m) => m.mistake));
    }
    if (isOn()) await between(s).catch((e: Error) => note(s, `The note-writer could not help: ${e.message}`));
    await answer(s);
    s.state = 'done';
    note(s, 'Done');
    if (!s.guest && isOn()) await tellTeacher(true);
  } catch (e) {
    s.state = 'failed';
    s.why = (e as Error).message;
    if (marked) s.sha = before;
    note(s, `Stopped: ${s.why}`);
    const judge = sentBy.get(s.id);
    if (judge && spent() === paid) giveBack(judge);
  }
  sentBy.delete(s.id);
  // And wiped again at once, so nothing of this student waits there for the next one.
  await cleanLab().catch((e: Error) => note(s, `The lab was not wiped afterwards: ${e.message}`));
}
/** Looks for zips in Box. Two looks never run at once, and a second one within 15 seconds gets the first one's answer. */
let looking: Promise<number> | undefined;
let lookedAt = 0;
function look(): Promise<number> {
  if (!isOn()) return Promise.resolve(0);
  if (looking && Date.now() - lookedAt < 15_000) return looking;
  lookedAt = Date.now();
  looking = lookInBox().then((found) => { found.forEach((s) => queue(s.id)); return found.length; });
  return looking;
}
/** Looks for new versions, so a student's fix is re-checked without anyone asking. */
const TEACHER = process.env.TEACHER_NAME || 'Teacher';
let watchedAt: string | undefined;
const teacherReport = () => report(all().map(withTalks), TEACHER, watchedAt, lastDay(), lesson.lastLesson());
/** Reads the teacher's words in the register, and changes the note of each student they are about. */
async function readRegister(): Promise<boolean> {
  const changed = await register.sync().catch((e: Error) => { console.log(`   Could not use the class register: ${e.message}`); return [] as string[]; });
  for (const id of changed) { const s = load(id); if (s?.box && s.state === 'done') await answer(s); }
  return changed.length > 0;
}
/** The planner's turn: the next lesson, when the class has changed. */
async function planLesson(): Promise<void> {
  if (!lesson.planning() || !isOn()) return;
  await lesson.plan(all().map(withTalks)).catch((e: Error) => console.log(`   No lesson was planned: ${e.message}`));
  await lesson.leave(TEACHER, box.leaveLesson).catch((e: Error) => console.log(`   Could not save the lesson in Box: ${e.message}`));
}
let told: string | undefined; // what "Who to see first" says now
/** "Who to see first", and the register, in the teacher's Box. */
async function tellTeacher(withRegister = false): Promise<void> {
  if (withRegister) await readRegister();
  const text = inWords(teacherReport());
  await box.leaveReport(text).then(() => { told = text; return lookAtBox(); }, (e: Error) => console.log(`   Could not save the report in Box: ${e.message}`));
}
/** Two rounds never run at once: the clock in here and the schedule outside may ask at the same moment. */
let going: Promise<void> | undefined;
function round(why: 'clock' | 'start'): Promise<void> {
  going ??= watch(why).finally(() => { going = undefined; });
  return going;
}
async function watch(why: 'clock' | 'start'): Promise<void> {
  // A knock ends the sleep, and every clock here runs on at the same moment: let the knock say first who it was.
  if (justWoke()) await new Promise((done) => setTimeout(done, 3000));
  woke(why);
  watchedAt = new Date().toISOString();
  looked();
  await look().catch((e: Error) => console.log(`   Could not look in Box: ${e.message}`));
  if (isOn() && await readRegister()) await tellTeacher();
  // Nobody has asked this student to explain anything yet: put the question in their note.
  if (isOn()) for (const s of all()) { const ask = s.state === 'done' && !s.box?.asked && toExplain(s); if (ask) await answer(s); }
  await planLesson();
  if (lesson.planning()) await lesson.compareRest(all().map(withTalks)).catch((e: Error) => console.log(`   Could not compare the class: ${e.message}`));
  if (isOn() && told !== inWords(teacherReport())) await tellTeacher(); // a new lesson, or the teacher changed their mind
  if (isOn()) await lookAtBox().catch((e: Error) => console.log(`   Could not show what is in Box: ${e.message}`));
  for (const s of all()) {
    if (s.guest || s.state !== 'done' || !s.findings.some((f) => f.status !== 'fixed')) continue;
    const sha = await latest(s).catch(() => s.sha);
    if (sha !== s.sha) again(s);
  }
}

/** Anyone may ask for a replay: it uses no AI. A limit keeps the lab free for marking. */
const asked: number[] = [];
function takeTurn(): void {
  const hourAgo = Date.now() - 3_600_000;
  while (asked[0] < hourAgo) asked.shift();
  if (asked.length >= REPLAYS_AN_HOUR) throw new Error('The lab has been asked many times this hour. Please try again later.');
  asked.push(Date.now());
}
/** Also free of AI, so anyone may ask for it. */
function askDrill() {
  const d = lastDrill();
  if (d?.state === 'waiting' || d?.state === 'running') return d;
  takeTurn();
  const next = saveDrill({ state: 'waiting', now: undefined, why: undefined, attempts: [] });
  queue(DRILL);
  return next;
}
function askReplay(s: Submission, id: string): Submission {
  const f = s.findings.find((x) => x.id === id);
  if (!f) throw new Error('Not found');
  if (s.state !== 'done') throw new Error('Red Pen is still working on this project. Try again when it is done.');
  if (f.replay?.state === 'waiting' || f.replay?.state === 'running') return s;
  takeTurn();
  f.replay = { state: 'waiting', at: new Date().toISOString() };
  save(s);
  queue(`${s.id}/${f.id}`);
  return s;
}

function askTogether(s: Submission, id: string): Submission {
  const f = s.findings.find((x) => x.id === id);
  if (!f || !versions(f)) throw new Error('There is only one version of this project so far');
  if (s.state !== 'done') throw new Error('Red Pen is still working on this project. Try again when it is done.');
  if (f.together?.state === 'waiting' || f.together?.state === 'running') return s;
  takeTurn();
  f.together = { state: 'waiting', at: new Date().toISOString(), before: f.together?.before, after: f.together?.after };
  save(s);
  queue(`${s.id}/${f.id}/together`);
  return s;
}

function again(s: Submission): Submission {
  if (s.state === 'marking' || s.state === 'waiting') return s;
  s.state = 'waiting';
  queue(save(s).id);
  return s;
}
async function add(who: Who, judge: string, student: string, link: string): Promise<Submission> {
  const typed = student.trim().slice(0, 50);
  if (!typed) throw new Error("Please write the student's name");
  const guest = who === 'judge';
  const name = guest ? `Guest: ${typed}` : typed; // never mixed up with the teacher's own students
  const { repo, ref } = readLink(link);
  const same = all().find((s) => s.repo.toLowerCase() === repo.toLowerCase() && s.student.toLowerCase() === name.toLowerCase());
  if (same) {
    if (guest) return same; // a judge pays for new projects only
    // The same student sent another version of the same project: check the old problems on it.
    if (same.state !== 'marking') same.ref = ref;
    return again(same);
  }
  // Better to say it now than to stop halfway. What is already waiting has to be paid too.
  const ahead = all().filter((s) => s.tried === undefined && (s.state === 'waiting' || s.state === 'marking')).length;
  if (enoughFor(LIMIT - spent()) <= ahead) throw new Error(`Red Pen’s AI credit is used up for now, so it cannot start a new project.${guest ? ' Everything else on the page still works, and uses none: every clip, “Do these clicks again now”, and “Before and after”.' : ''}`);
  const sha = await newestOnGitHub({ repo, ref }); // a wrong link must not cost a judge one of their projects
  if (guest) takeJudgeUse(judge);
  const s = save({ id: `${slug(name) || 'student'}-${randomUUID().slice(0, 6)}`, student: name, guest: guest || undefined, repo, ref, sha, addedAt: new Date().toISOString(), state: 'waiting', findings: [], unfilmed: [], fakes: [], usd: 0, log: [] });
  if (guest) sentBy.set(s.id, judge);
  queue(s.id);
  return s;
}

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.mp3': 'audio/mpeg' };
const SAFE = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'; frame-ancestors 'none'" };
const json = (res: ServerResponse, status: number, body: unknown) => res.writeHead(status, { ...SAFE, 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));

/** Sends a file, or the part of it a video player asks for. */
function send(req: IncomingMessage, res: ServerResponse, name: string, data: Buffer): void {
  const head = { ...SAFE, 'content-type': TYPES[path.extname(name)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
  const m = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) { res.writeHead(200, { ...head, 'content-length': data.length }).end(data); return; }
  const start = m[1] ? Number(m[1]) : Math.max(0, data.length - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), data.length - 1) : data.length - 1;
  if (start > end) { res.writeHead(416, { 'content-range': `bytes */${data.length}` }).end(); return; }
  res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${data.length}`, 'content-length': end - start + 1 }).end(data.subarray(start, end + 1));
}
async function read(req: IncomingMessage): Promise<Record<string, unknown>> {
  // Another website cannot send this kind of request on the teacher's behalf.
  if (!req.headers['content-type']?.startsWith('application/json')) throw new Error('Expected JSON');
  let t = '';
  for await (const c of req) { t += c; if (t.length > 5000) throw new Error('Too long'); }
  return JSON.parse(t || '{}');
}
/** A knock from another computer, as it was sent: its signature is over these bytes. */
async function readRaw(req: IncomingMessage, most: number): Promise<Buffer> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const c of req) { parts.push(c as Buffer); size += (c as Buffer).length; if (size > most) throw new Error('Too long'); }
  return Buffer.concat(parts);
}
/** A recording from the student's browser: about 90 seconds at most. */
async function readSound(req: IncomingMessage): Promise<Uint8Array> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const c of req) { parts.push(c as Buffer); size += (c as Buffer).length; if (size > 3_000_000) throw new Error('This recording is too long. Please keep it under 90 seconds.'); }
  return Buffer.concat(parts);
}
createServer(async (req, res) => {
  try {
    const at = decodeURIComponent(new URL(req.url ?? '/', 'http://desk').pathname);
    if (req.method === 'POST' && at === '/hook/github') {
      const body = await readRaw(req, 2_000_000);
      if (!hooksOn() || !fromGitHub(body, String(req.headers['x-hub-signature-256'] ?? ''))) return void json(res, 403, { error: 'This knock is not signed by GitHub.' });
      woke('github');
      if (req.headers['x-github-event'] !== 'push') return void json(res, 200, { ok: true });
      const about = pushed(JSON.parse(body.toString('utf8')), all());
      json(res, 202, { found: about.length }); // GitHub waits 10 seconds at most
      for (const s of about) {
        const sha = await latest(s).catch(() => s.sha);
        if (sha === s.sha || s.state === 'marking' || s.state === 'waiting') continue;
        did(`GitHub said ${s.student} pushed a new version`);
        again(s);
      }
      return;
    }
    if (req.method === 'POST' && at === '/hook/round') {
      if (!fromSchedule(String(req.headers['x-round'] ?? ''))) return void json(res, 403, { error: 'Only the schedule on this computer can ask for this.' });
      woke('clock');
      await round('clock');
      return void json(res, 200, { ok: true });
    }
    if (at !== '/health') { pageUsed(); woke('page'); }
    const talk = at.match(/^\/api\/submissions\/([\w-]+)\/talk\/([\w-]+)$/);
    if (req.method === 'POST' && talk) {
      const s = load(talk[1]);
      const f = s?.findings.find((x) => x.id === talk[2]);
      if (!s || !f) return void json(res, 404, { error: 'Not found' });
      const key = String(req.headers['x-student-key'] ?? '');
      if (key && !isStudent(s.id, key)) return void json(res, 403, { error: 'This link is not right. Please ask your teacher for a new one.' });
      const type = String(req.headers['content-type'] ?? '').split(';')[0];
      // Another website cannot send either kind on somebody's behalf.
      const given = /^audio\/(webm|mp4|ogg|mpeg|wav|aac)$/.test(type) ? { sound: await readSound(req), type } : { text: String((await read(req)).text ?? '') };
      const reply = await answerTo(s, f, key ? { student: true } : { visitor: visitor(req.headers['x-visitor']) }, given);
      if (key && reply.done && !s.guest) {
        const now = withTalks(load(s.id)!);
        void lesson.shareHeard(now, now.findings.find((x) => x.id === f.id)!).catch((e: Error) => console.log(`   Could not share an answer: ${e.message}`));
        if (isOn()) void tellTeacher(true);
      }
      return void json(res, 200, reply);
    }
    const mine = at.match(/^\/api\/submissions\/([\w-]+)\/says\/([\w-]+)$/);
    if (req.method === 'POST' && mine) {
      const w = await read(req);
      if (whoIs(String(req.headers['x-teacher-code'] ?? '')) !== 'teacher') return void json(res, 403, { error: 'Only the teacher can change this.' });
      const s = load(mine[1]);
      const f = s?.findings.find((x) => x.id === mine[2]);
      if (!s || !f || s.guest) return void json(res, 404, { error: 'Not found' });
      if (s.state !== 'done') throw new Error('Red Pen is still working on this project. Try again when it is done.');
      // The student's note, the register and "Who to see first" follow by themselves.
      if (register.take(s, f, { no: w.no === true ? 'yes' : '', add: String(w.add ?? '').trim().slice(0, 600) })) { if (s.box) await answer(s); if (isOn()) void tellTeacher(true); }
      return void json(res, 200, withTalks(load(s.id)!));
    }
    if (req.method === 'POST') {
      const body = await read(req);
      if (at === '/api/drill') return void json(res, 200, askDrill());
      if (at === '/api/box') return void json(res, 200, { on: isOn(), found: await look() });
      const wanted = at.match(/^\/api\/submissions\/([\w-]+)\/(replay|together)\/([\w-]+)$/);
      if (wanted) {
        const s = load(wanted[1]);
        return void (s ? json(res, 200, (wanted[2] === 'replay' ? askReplay : askTogether)(s, wanted[3])) : json(res, 404, { error: 'Not found' }));
      }
      const who = whoIs(String(req.headers['x-teacher-code'] ?? ''));
      if (!who) return void json(res, 403, { error: 'This needs the teacher code or the judge code.' });
      if (at === '/api/submissions') return void json(res, 200, await add(who, visitor(req.headers['x-visitor']), String(body.student ?? ''), String(body.link ?? '')));
      if (who !== 'teacher') return void json(res, 403, { error: 'Only the teacher can do this.' });
      const s = load(at.match(/^\/api\/submissions\/([\w-]+)\/again$/)?.[1] ?? '');
      if (!s) return void json(res, 404, { error: 'Not found' });
      return void json(res, 200, again(s));
    }
    if (at === '/api/code') {
      const who = whoIs(String(req.headers['x-teacher-code'] ?? ''));
      return void json(res, 200, { who: who ?? null, left: who === 'judge' ? judgeLeft(visitor(req.headers['x-visitor']), LIMIT - spent()) : null });
    }
    if (at === '/health') return void json(res, 200, { ok: true });
    if (at === '/api/submissions') return void json(res, 200, all().map(withTalks).map(({ log, fakes, ...s }) => ({ ...s, latest: log.at(-1)?.text })));
    if (at === '/api/drill') return void json(res, 200, lastDrill() ?? null);
    if (at === '/api/box') return void json(res, 200, { on: isOn(), talk: await canTalk() });
    if (at === '/api/report') return void json(res, 200, teacherReport());
    if (at === '/api/diary') return void json(res, 200, { ...diaryFor(), lease });
    if (at === '/api/board') return void json(res, 200, forPage());
    if (at === '/api/lesson') return void json(res, 200, lesson.lastLesson() ?? null);
    if (at === '/api/box-view') { const v = boxView(); return void json(res, 200, v ? { ...v, register: register.rows(all().map(withTalks), {}).problems.map((r) => r.slice(0, 5)) } : null); }
    if (at === '/api/class') return void json(res, 200, sharedMistakes(all().map(withTalks)));
    const s = load(at.match(/^\/(?:api\/submissions|clips|say)\/([\w-]+)/)?.[1] ?? '');
    if (s && at === `/api/submissions/${s.id}/link`) return void (whoIs(String(req.headers['x-teacher-code'] ?? '')) === 'teacher' ? json(res, 200, { key: studentKey(s.id) }) : json(res, 403, { error: 'Only the teacher can copy this link.' }));
    if (at.startsWith('/said/')) { const sound = said(at.slice(6)); return void (sound ? send(req, res, at, sound) : json(res, 404, { error: 'Not found' })); }
    if (at === '/say/first.mp3') return void send(req, res, at, await speak(reportAloud(teacherReport())));
    if (at === '/say/lesson.mp3') { const l = lesson.lastLesson(); return void (l ? send(req, res, at, await speak(lesson.lessonAloud(l))) : json(res, 404, { error: 'Not found' })); }
    if (at.startsWith('/say/')) {
      const [, id, what] = at.match(/^\/say\/[\w-]+\/([\w-]+)\/(question|problem)\.mp3$/) ?? [];
      const f = s?.findings.find((x) => x.id === id);
      const words = what === 'question' ? f?.question?.ask : f && `${f.title}. What should happen: ${f.expected}`;
      return void (words ? send(req, res, at, await speak(words)) : json(res, 404, { error: 'Not found' }));
    }
    if (at.startsWith('/api/')) return void (s ? json(res, 200, withTalks(s)) : json(res, 404, { error: 'Not found' }));
    if (at.startsWith('/clips/')) {
      const names = s ? ['now.jpg', ...s.findings.flatMap((f) => [f.replay?.clip, f.together?.before, f.together?.after, ...f.looks.map((l) => l.clip)])] : [];
      const name = names.find((n) => n && at === `/clips/${s!.id}/${n}`);
      return void (s && name ? send(req, res, name, readClip(s, name)) : json(res, 404, { error: 'Not found' }));
    }
    const root = path.resolve(PAGE);
    const file = path.resolve(root, `.${at === '/' ? '/index.html' : at}`);
    if (!file.startsWith(root + path.sep) || !path.extname(file) || !existsSync(file)) return void json(res, 404, { error: 'Not found' });
    send(req, res, file, readFileSync(file));
  } catch (e) { json(res, 400, { error: (e as Error).message }); }
}).listen(PORT, () => console.log(`Red Pen is ready on port ${PORT}`));

// Carry on with anything that was cut off by a restart.
for (const s of all()) {
  if (s.state === 'waiting' || s.state === 'marking') queue(s.id);
  for (const f of s.findings) if (f.replay?.state === 'waiting' || f.replay?.state === 'running') queue(`${s.id}/${f.id}`);
  for (const f of s.findings) if (f.together?.state === 'waiting' || f.together?.state === 'running') queue(`${s.id}/${f.id}/together`);
}
if (['waiting', 'running'].includes(lastDrill()?.state ?? '')) queue(DRILL);
setInterval(() => void round('clock'), WATCH_MINUTES * 60_000);
setInterval(tick, 10_000);
void round('start'); // and once now, because this computer may have been asleep
