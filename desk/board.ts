// The message board: a second Pinecone index that all three agents write on, and read from.
// What broke is in the first index, for the tester alone. Here each agent pins short messages for the others, in a slice of its own,
// so three agents can write at the same moment and never touch each other's messages. Whoever reads asks the other slices at once.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { call, connector } from './connectors.js';
import { DATA } from './store.js';
import type { Agent, Board, Finding, Lesson, Message, Submission, Used } from './types.js';

export const BOARD = 'red-pen-board';
const V = { 'X-Pinecone-Api-Version': '2026-10' };
const space = process.env.MEMORY_SPACE ?? 'class';
export const AGENTS: Agent[] = ['tester', 'listener', 'planner'];
const sliceOf = (a: Agent) => `${space}-from-${a}`;

// A copy of the newest messages is kept here, only for the page. The agents always ask Pinecone.
const BOOK = path.join(DATA, 'board.json');
type Book = { posted: Message[]; used: Used[]; searches: number };
export const book = (): Book => (existsSync(BOOK) ? JSON.parse(readFileSync(BOOK, 'utf8')) : { posted: [], used: [], searches: 0 });
const keep = (b: Book) => { mkdirSync(DATA, { recursive: true }); writeFileSync(`${BOOK}.new`, JSON.stringify(b, null, 1)); renameSync(`${BOOK}.new`, BOOK); };

/** Pins messages in this agent's own slice. The same id replaces an older message. */
export async function pin(from: Agent, messages: { id: string; text: string; at?: string }[]): Promise<number> {
  const base = await connector('pinecone');
  if (!base || !messages.length) return 0;
  const list = messages.map((m): Message => ({ id: m.id, from, text: m.text.trim().slice(0, 600), at: m.at ?? new Date().toISOString() }));
  const r = await call('POST', `${base}/indexes/${BOARD}/namespaces/${sliceOf(from)}/documents/upsert`, { documents: list.map((m) => ({ _id: m.id, message: m.text, sender: m.from, at: m.at })) }, V);
  if (r.status >= 300) throw new Error(`Pinecone's message board answered ${r.status}`);
  const b = book();
  const ids = new Set(list.map((m) => m.id));
  keep({ ...b, posted: [...b.posted.filter((m) => !ids.has(m.id)), ...list].sort((x, y) => x.at.localeCompare(y.at)).slice(-60) });
  return list.length;
}
/** What the other agents wrote that is close to this. One search in each of their slices, all at the same moment. */
export async function readOthers(me: Agent, about: string, each = 3): Promise<Message[]> {
  const base = await connector('pinecone');
  if (!base || !about.trim()) return [];
  const others = AGENTS.filter((a) => a !== me);
  const query = about.slice(0, 1500);
  const found = await Promise.all(others.map(async (from) => {
    const r = await call('POST', `${base}/indexes/${BOARD}/namespaces/${sliceOf(from)}/documents/search`, {
      top_k: each, include_fields: ['message', 'at'],
      score_by: [{ alias: 'meaning', type: 'embed', fields: ['message'], query }, { alias: 'words', type: 'text', fields: ['message'], query }],
      fusion: { type: 'rrf', clauses: { meaning: { weight: 1 }, words: { weight: 0.4 } } },
    }, V);
    if (r.status === 404) return []; // this agent has not written anything yet
    if (r.status !== 200) throw new Error(`Pinecone's message board answered ${r.status}`);
    return ((r.json.matches ?? []) as Record<string, any>[]).map((m): Message => ({ id: m._id, from, text: String((m.fields ?? m).message ?? ''), at: String((m.fields ?? m).at ?? '') })).filter((m) => m.text);
  }));
  const b = book();
  keep({ ...b, searches: b.searches + others.length });
  return found.flat();
}
export function used(m: Message, by: Agent, forWhat: string): void {
  const b = book();
  keep({ ...b, used: [...b.used, { id: m.id, from: m.from, by, text: m.text, at: new Date().toISOString(), for: forWhat }].slice(-60) });
}

// What each agent writes. No student and no project is ever named.
export const fromTester = (f: Finding) => ({ id: f.id, text: `${f.mistake ? `${f.mistake}. ` : ''}${f.title}`, at: f.looks[0]?.at });
export function fromListener(f: Finding): { id: string; text: string; at?: string }[] {
  const last = f.talk?.turns.at(-1);
  return f.talk && last && f.talk.level !== 'explained' ? [{ id: `${f.id}-said`, text: `A student could not explain this yet. I asked: ${last.ask} What was missing: ${last.missed}`, at: f.talk.at }] : [];
}
export const fromPlanner = (l: Lesson) => ({ id: `lesson-${l.at.slice(0, 19).replace(/\W/g, '')}`, text: `Next lesson: ${l.topic}. ${l.why}`, at: l.at });
/** Everything that belongs on the board now. Used once, when the board is new. Visitors' projects are never on it. */
export function everything(list: Submission[], l?: Lesson): Record<Agent, { id: string; text: string; at?: string }[]> {
  const findings = list.filter((s) => !s.guest && s.state === 'done').flatMap((s) => s.findings.filter((f) => !f.notAProblem));
  return { tester: findings.map(fromTester), listener: findings.flatMap(fromListener), planner: l ? [fromPlanner(l)] : [] };
}
export const forPage = (): Board => { const b = book(); return { posted: b.posted.slice(-30).reverse(), used: b.used.slice(-12).reverse(), searches: b.searches, count: Object.fromEntries(AGENTS.map((a) => [a, b.posted.filter((m) => m.from === a).length])) as Board['count'] }; };
