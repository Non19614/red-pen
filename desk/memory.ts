// Red Pen's instinct, kept in Pinecone: not documents, but ways to break things.
// Each memory holds the exact clicks that broke one project. A new project is compared by meaning, by words and by code,
// and the clicks that broke the most similar ones are tried on it. No student names are ever stored here.
import { call, connector } from './connectors.js';
import type { Origin, Step } from './types.js';

export const INDEX = 'red-pen-breaks';
const V = { 'X-Pinecone-Api-Version': '2026-10' };
const space = process.env.MEMORY_SPACE ?? 'class';
/** One index, and a slice of it for each job. The tester writes what broke. The planner sorts it by idea, together with what the listener heard, and keeps its lessons. */
const SLICE = { breaks: space, ideas: `${space}-ideas`, lessons: `${space}-lessons` } as const;
export type Break = { _id: string; about: string; cause: string; title: string; project: string; mistake?: string; steps: string };
export type Remembered = { id: string; title: string; project: string; mistake?: string; steps: Step[] };

export async function remember(breaks: Break[], slice: keyof typeof SLICE = 'breaks'): Promise<number> {
  const base = await connector('pinecone');
  if (!base || !breaks.length) return 0;
  const r = await call('POST', `${base}/indexes/${INDEX}/namespaces/${SLICE[slice]}/documents/upsert`, { documents: breaks }, V);
  if (r.status >= 300) throw new Error(`Pinecone answered ${r.status}`);
  return breaks.length;
}
async function search(slice: keyof typeof SLICE, text: string, top: number): Promise<Record<string, any>[]> {
  const base = await connector('pinecone');
  if (!base) return [];
  const query = text.slice(0, 1500);
  const r = await call('POST', `${base}/indexes/${INDEX}/namespaces/${SLICE[slice]}/documents/search`, {
    top_k: top, include_fields: ['title'],
    score_by: [{ alias: 'meaning', type: 'embed', fields: ['about'], query }, { alias: 'words', type: 'text', fields: ['about'], query }],
    fusion: { type: 'rrf', clauses: { meaning: { weight: 1 }, words: { weight: 0.4 } } },
  }, V);
  if (r.status !== 200) throw new Error(`Pinecone answered ${r.status}`);
  return r.json.matches ?? [];
}
/** Which ideas are closest to this one? */
export const nearIdeas = async (text: string, top: number): Promise<string[]> => (await search('ideas', text, top)).map((m) => m._id as string);
/** New slips can be searched after a moment. */
export async function settled(text: string, id: string): Promise<void> {
  for (let i = 0; i < 20; i++) { if ((await nearIdeas(text, 5)).includes(id)) return; await new Promise((done) => setTimeout(done, 2000)); }
  throw new Error('Pinecone did not show the new slips');
}
export const lessonsBefore = async (text: string): Promise<string[]> => (await search('lessons', text, 5).catch(() => [])).map((m) => String((m.fields ?? m).title ?? '')).filter(Boolean);
/** How a project is described when Red Pen looks for similar ones. */
export const question = (repo: string, text: string) => `${repo.split('/')[1]}. ${text}`;
/** What broke projects like this one before? Leaves out the project itself. */
export async function recall(about: string, code: string, notProject: string, top = 6): Promise<Remembered[]> {
  const base = await connector('pinecone');
  if (!base) return [];
  const r = await call('POST', `${base}/indexes/${INDEX}/namespaces/${space}/documents/search`, {
    top_k: 20,
    include_fields: ['title', 'project', 'mistake', 'steps'],
    score_by: [
      { alias: 'meaning', type: 'embed', fields: ['about'], query: about.slice(0, 1500) },
      { alias: 'words', type: 'text', fields: ['about'], query: about.slice(0, 1500) },
      { alias: 'code', type: 'text', fields: ['cause'], query: code.slice(0, 1500) },
    ],
    fusion: { type: 'rrf', clauses: { meaning: { weight: 1 }, words: { weight: 0.7 }, code: { weight: 0.5 } } },
  }, V);
  if (r.status !== 200) throw new Error(`Pinecone answered ${r.status}`);
  const seen = new Set<string>();
  const found: Remembered[] = [];
  for (const m of (r.json.matches ?? []) as Record<string, any>[]) {
    const f = (m.fields ?? m) as Break;
    const same = f.mistake || f.title;
    if (f.project === notProject || seen.has(same)) continue; // six different ideas, not one idea six times
    seen.add(same);
    try { found.push({ id: m._id, title: f.title, project: f.project, mistake: f.mistake, steps: JSON.parse(f.steps) }); } catch { /* a damaged memory is no use */ }
    if (found.length === top) break;
  }
  return found;
}
/** Why did this old break come back? Asks Pinecone the same question in each way on its own, and looks up its place.
 *  Breaks from one project share the same description, so meaning and words place the project. Code places the break itself. */
export async function why(id: string, about: string, code: string, leaveOut: string[]): Promise<Pick<Origin, 'projects' | 'breaks' | 'meaning' | 'words' | 'code'> | undefined> {
  const base = await connector('pinecone');
  if (!base) return undefined;
  const list = async (score: object) => {
    const r = await call('POST', `${base}/indexes/${INDEX}/namespaces/${space}/documents/search`, { top_k: 100, include_fields: ['project'], score_by: [score] }, V);
    if (r.status !== 200) throw new Error(`Pinecone answered ${r.status}`);
    return ((r.json.matches ?? []) as Record<string, any>[]).map((m) => ({ id: m._id as string, project: (m.fields ?? m).project as string })).filter((m) => !leaveOut.includes(m.project));
  };
  const [meaning, words, byCode] = await Promise.all([
    list({ type: 'embed', fields: ['about'], query: about.slice(0, 1500) }),
    list({ type: 'text', fields: ['about'], query: about.slice(0, 1500) }),
    list({ type: 'text', fields: ['cause'], query: code.slice(0, 1500) }),
  ]);
  const project = meaning.find((m) => m.id === id)?.project;
  if (!project) return undefined;
  const place = (n: number) => (n < 0 ? undefined : n + 1);
  const projects = [...new Set(meaning.map((m) => m.project))];
  return { projects: projects.length, breaks: meaning.length, meaning: place(projects.indexOf(project)), words: place([...new Set(words.map((m) => m.project))].indexOf(project)), code: place(byCode.findIndex((m) => m.id === id)) };
}
/** The words this code uses most, for finding projects written in a similar way. */
export function codeWords(source: string): string {
  const common = new Set('const function return document true false null undefined this else import from export default class value className type text name index item length push forEach addEventListener querySelector getElementById'.split(' '));
  const count = new Map<string, number>();
  for (const w of source.match(/[A-Za-z_]{4,}/g) ?? []) if (!common.has(w)) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([w]) => w).join(' ');
}
