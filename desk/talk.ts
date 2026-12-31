// A student answers Red Pen's question about their own code, out loud or by typing. Two questions at most, then the teacher takes over.
// A student opens it with their own link, and the teacher sees what they said. Anyone else may try it, and that is not kept.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { withAlike } from './alike.js';
import { understand } from './spoken.js';
import { withSays } from './says.js';
import { DATA } from './store.js';
import type { Finding, Reply, Submission, Talk, Turn } from './types.js';
import { hear, names, sayLater } from './voice.js';

const TRIES = 3; // for one question
const ALL = Number(process.env.VISITOR_ANSWERS ?? 60); // what visitors may use together, because each answer costs a little AI credit
const EACH = Number(process.env.VISITOR_EACH ?? 6);

// Kept beside the notebook, not in it: Red Pen may be writing there while a student talks.
const file = (id: string) => path.join(DATA, id, 'talks.json');
const talks = (id: string): Record<string, Talk> => (existsSync(file(id)) ? JSON.parse(readFileSync(file(id), 'utf8')) : {});
/** The project with what the student said and what the teacher wrote about it. */
export const withTalks = (s: Submission): Submission => { const t = talks(s.id); return withAlike(withSays({ ...s, findings: s.findings.map((f) => (t[f.id] ? { ...f, talk: t[f.id] } : f)) })); };

const book = () => path.join(DATA, 'visitor-answers.json');
const used = (): Record<string, number> => (existsSync(book()) ? JSON.parse(readFileSync(book(), 'utf8')) : {});
function room(who: string): void {
  const u = used();
  if (Object.values(u).reduce((a, b) => a + b, 0) >= ALL) throw new Error('Visitors have used all the free answers. You can still read what the students said.');
  if ((u[who] ?? 0) >= EACH) throw new Error(`You have tried ${EACH} answers. The rest are for other visitors.`);
}
const count = (who: string) => { const u = used(); writeFileSync(book(), JSON.stringify({ ...u, [who]: (u[who] ?? 0) + 1 })); };

const visits = new Map<string, Talk>(); // what visitors said, until the desk restarts
const listened: number[] = [];
const busy = new Set<string>();

export type Answer = { sound: Uint8Array; type: string } | { text: string };

export async function answerTo(s: Submission, f: Finding, who: { student: true } | { visitor: string }, given: Answer): Promise<Reply> {
  if (!f.question) throw new Error('There is no question for this problem');
  const key = 'student' in who ? `${s.id}/${f.id}` : `${who.visitor}/${s.id}/${f.id}`;
  if (busy.has(key)) throw new Error('Red Pen is still thinking about your last answer');
  busy.add(key);
  try {
    const old = 'student' in who ? talks(s.id)[f.id] : visits.get(key);
    const last = old?.turns.at(-1);
    const second = old?.turns.length === 1 && last?.next ? last : undefined;
    if ('student' in who) { if (!second && (old?.tries ?? 0) >= TRIES) throw new Error(`You have answered this ${TRIES} times. Please talk about it with your teacher.`); }
    else {
      room(who.visitor);
      while (listened[0] < Date.now() - 3_600_000) listened.shift();
      if (listened.length >= 120) throw new Error('Many people are trying this now. Please try again later.');
      listened.push(Date.now());
    }
    const ask = second?.next ?? f.question.ask;
    const said = ('text' in given ? given.text : (await hear(given.sound, given.type, names([f.question.ask, f.question.listenFor, f.cause]))).text).trim().slice(0, 2000);
    if (!said) throw new Error('I could not hear any words. Please try again, a little closer to the microphone.');
    if ('visitor' in who) count(who.visitor);
    const { usd: _, ...heard } = await understand(f, ask, said, second && { ask: second.ask, said: second.said });
    const turn: Turn = { ask, said, typed: 'text' in given || undefined, ...heard, next: second ? undefined : heard.next };
    const talk: Talk = { at: new Date().toISOString(), tries: (old?.tries ?? 0) + (second ? 0 : 1), level: turn.level, turns: second ? [...old!.turns, turn] : [turn] };
    if ('student' in who) writeFileSync(file(s.id), JSON.stringify({ ...talks(s.id), [f.id]: talk }, null, 1));
    else { visits.set(key, talk); if (visits.size > 500) visits.delete(visits.keys().next().value!); }
    const { missed, ...rest } = turn;
    return { turn: 'student' in who ? rest : turn, done: !turn.next, sound: turn.next && (await sayLater(turn.next)) };
  } finally { busy.delete(key); }
}
