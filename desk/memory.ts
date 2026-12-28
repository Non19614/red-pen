// Red Pen's instinct, kept in Pinecone: not documents, but ways to break things.
// Each memory holds the exact clicks that broke one project. A new project is compared by meaning, by words and by code,
// and the clicks that broke the most similar ones are tried on it. No student names are ever stored here.
import { call, connector } from './connectors.js';
import type { Step } from './types.js';

export const INDEX = 'red-pen-breaks';
const V = { 'X-Pinecone-Api-Version': '2026-10' };
const space = process.env.MEMORY_SPACE ?? 'class';
export type Break = { _id: string; about: string; cause: string; title: string; project: string; mistake?: string; steps: string };
export type Remembered = { id: string; title: string; project: string; mistake?: string; steps: Step[] };

export async function remember(breaks: Break[]): Promise<number> {
  const base = await connector('pinecone');
  if (!base || !breaks.length) return 0;
  const r = await call('POST', `${base}/indexes/${INDEX}/namespaces/${space}/documents/upsert`, { documents: breaks }, V);
  if (r.status >= 300) throw new Error(`Pinecone answered ${r.status}`);
  return breaks.length;
}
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
/** The words this code uses most, for finding projects written in a similar way. */
export function codeWords(source: string): string {
  const common = new Set('const function return document true false null undefined this else import from export default class value className type text name index item length push forEach addEventListener querySelector getElementById'.split(' '));
  const count = new Map<string, number>();
  for (const w of source.match(/[A-Za-z_]{4,}/g) ?? []) if (!common.has(w)) count.set(w, (count.get(w) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([w]) => w).join(' ');
}
