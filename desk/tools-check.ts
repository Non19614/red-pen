// Can Red Pen really use Pinecone and Box from this Sprite? Uses real breaks and a real clip. No AI model is called except Box's own, if allowed.
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
type Conn = { provider?: string; display_name?: string; gateway_base_url?: string };
const { connections = [] } = process.env.TOOLS_BASE ? { connections: [{ provider: 'pinecone', gateway_base_url: `${process.env.TOOLS_BASE}/p` }, { provider: 'box', gateway_base_url: `${process.env.TOOLS_BASE}/b` }] as Conn[] } : ((await (await fetch('http://sprite.internal/v1/gateway/list')).json()) as { connections?: Conn[] });
const base = (re: RegExp) => connections.find((c) => re.test(`${c.provider} ${c.display_name}`))?.gateway_base_url?.replace(/\/$/, '');
const pause = (s: number) => new Promise((r) => setTimeout(r, s * 1000)); const dir = process.env.TOOLS_DIR ?? '../tools';
type Out = { status: number; j: any; text: string };
async function call(method: string, url: string, body?: unknown, headers: Record<string, string> = {}): Promise<Out> {
  for (let i = 0; ; i++) {
    const form = body instanceof FormData; const r = await fetch(url, { method, headers: { ...(body && !form ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? (form ? body : JSON.stringify(body)) : undefined, signal: AbortSignal.timeout(120_000) });
    const text = await r.text(); if (r.status === 502 && i < 3) { await pause(2 + i * 2); continue; } let j: any = {}; try { j = JSON.parse(text); } catch { /* not JSON */ } return { status: r.status, j, text: text.replace(/\s+/g, ' ').slice(0, 260) };
  }
}
let ok = 0; let no = 0; const say = (good: boolean, name: string, more = '') => { good ? ok++ : no++; console.log(`${good ? 'YES' : 'NO '}  ${name}${more ? `: ${more}` : ''}`); return good; };

async function pinecone() {
  console.log('\n== Pinecone'); const b = base(/pinecone/i); if (!say(!!b, 'connector found')) return; const V = { 'X-Pinecone-Api-Version': '2026-10' }; const name = 'red-pen-breaks';
  const list = await call('GET', `${b}/indexes`, undefined, V); if (!say(list.status === 200, 'can list indexes', list.status === 200 ? '' : `${list.status} ${list.text}`)) return;
  if (!(list.j.indexes ?? []).some((i: { name: string }) => i.name === name)) {
    const c = await call('POST', `${b}/indexes`, { name, deployment: { deployment_type: 'managed', cloud: 'aws', region: 'us-east-1' }, read_capacity: { mode: 'OnDemand' }, deletion_protection: 'disabled', schema: { fields: { about: { type: 'string', full_text_search: { language: 'en' }, embed: {} }, cause: { type: 'string', full_text_search: { language: 'en' } } } } }, V);
    if (!say(c.status < 300, 'new document index made, with Pinecone making the embeddings', c.status < 300 ? '' : `${c.status} ${c.text}`)) return;
  }
  for (let i = 0; i < 60; i++) { const d = await call('GET', `${b}/indexes/${name}`, undefined, V); if (d.j.status?.ready) break; await pause(2); }
  const docs = JSON.parse(readFileSync(`${dir}/breaks.json`, 'utf8')) as { _id: string }[]; const at = `${b}/indexes/${name}/namespaces/check/documents`; const u = await call('POST', `${at}/upsert`, { documents: docs }, V);
  if (!say(u.status < 300, `${docs.length} real breaks saved with their exact clicks`, u.status < 300 ? '' : `${u.status} ${u.text}`)) return;
  const search = (q: { about: string; code: string }, weights: boolean) => { const w = (n: string) => (weights ? { alias: n } : {}); return call('POST', `${at}/search`, { top_k: 3, include_fields: ['title', 'project', 'steps'], score_by: [{ type: 'embed', fields: ['about'], query: q.about, ...w('meaning') }, { type: 'text', fields: ['about'], query: q.about, ...w('words') }, { type: 'text', fields: ['cause'], query: q.code, ...w('code') }], fusion: { type: 'rrf', ...(weights ? { clauses: { meaning: { weight: 1 }, words: { weight: 0.7 }, code: { weight: 0.5 } } } : {}) } }, V); };
  const qs = JSON.parse(readFileSync(`${dir}/queries.json`, 'utf8')) as { id: string; about: string; code: string }[]; let r = await search(qs[0], true); let weights = r.status === 200; say(weights, 'search by meaning + words + code, with weights (the December feature)', weights ? '' : `${r.status} ${r.text}`); if (!weights) { r = await search(qs[0], false); if (!say(r.status === 200, 'the same search without weights', r.status === 200 ? '' : `${r.status} ${r.text}`)) return; }
  for (let i = 0; i < 30 && !(r.j.matches ?? []).length; i++) { await pause(2); r = await search(qs[0], weights); } say((r.j.matches ?? []).length > 0, 'saved breaks can be found again'); let clicks = false;
  for (const q of qs) { const m = ((await search(q, weights)).j.matches ?? []) as Record<string, any>[]; console.log(`\n     New project "${q.id}": ${q.about.slice(0, 90)}`); for (const x of m) { const f = x.fields ?? x; try { clicks ||= JSON.parse(f.steps).length >= 0; } catch { /* no clicks came back */ } console.log(`       try -> [${f.project}] ${f.title}`); } }
  console.log(''); say(clicks, 'the exact clicks come back, ready to try');
}

async function box() {
  console.log('\n== Box'); const b = base(/\bbox\b/i); if (!say(!!b, 'connector found')) return; const root = await call('GET', `${b}/2.0/folders/0/items?fields=id,name,type&limit=1000`); if (!say(root.status === 200, 'can read the account', root.status === 200 ? `${(root.j.entries ?? []).length} things in it` : `${root.status} ${root.text}`)) return;
  const folder = async (name: string, parent: string): Promise<string | undefined> => { const c = await call('POST', `${b}/2.0/folders`, { name, parent: { id: parent } }); const id = c.j.id ?? c.j.context_info?.conflicts?.[0]?.id; if (!id) console.log(`     ${c.status} ${c.text}`); return id; };
  const top = await folder('Red Pen', '0'); const mine = top && (await folder(`check ${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}`, top)); if (!say(!!mine, 'can make a folder for a student')) return;
  const clip = readFileSync(`${dir}/clip.mp4`); const put = (url: string, attributes: object, data: Uint8Array, name: string) => { const f = new FormData(); f.append('attributes', JSON.stringify(attributes)); f.append('file', new Blob([data as never]), name); return call('POST', url, f); };
  const up = await put(`${b}/upload/files/content`, { name: 'broken.mp4', parent: { id: mine } }, clip, 'broken.mp4'); const id = up.j.entries?.[0]?.id as string | undefined; if (!say(!!id, 'can save a clip', id ? '' : `${up.status} ${up.text}`)) return;
  const back = await fetch(`${b}/2.0/files/${id}/content`); const same = back.ok && Buffer.compare(Buffer.from(await back.arrayBuffer()), clip) === 0; say(same, 'the clip comes back exactly the same', same ? '' : String(back.status));
  const v = await put(`${b}/upload/files/${id}/content`, { name: 'broken.mp4' }, clip, 'broken.mp4'); say(v.status < 300, 'can save a second version when a student sends it again', v.status < 300 ? '' : `${v.status} ${v.text}`);
  const ev = await call('GET', `${b}/2.0/folders/${mine}/items?fields=id,name,modified_at`); say(ev.status === 200 && ev.j.entries?.length === 1, 'can see what is in the folder (needed to notice new work)');
  console.log('\n== Box AI (expected to be blocked)'); const prompt = 'Watch this clip of someone using a web page. What goes wrong? Answer in one sentence.';
  const a = await call('POST', `${b}/2.0/ai/ask`, { mode: 'single_item_qa', prompt, items: [{ id, type: 'file' }] }); say(a.status < 300 && !!a.j.answer, 'Box AI can answer about the clip', a.j.answer ?? `${a.status} ${a.text}`);
  const g = await call('POST', `${b}/a2a/message:send`, { message: { messageId: randomUUID(), role: 'ROLE_USER', parts: [{ text: prompt }, { data: { id, type: 'file' }, mediaType: 'application/vnd.box.source-reference+json' }] } }, { 'A2A-Version': '1.0' }); const said = (g.j.task?.artifacts ?? []).flatMap((x: any) => x.parts ?? []).map((p: any) => p.text ?? '').join(' ').trim(); say(g.status < 300 && !!said, 'Box Agent can watch the clip', said ? said.slice(0, 400) : `${g.status} ${g.text}`);
}
for (const f of [pinecone, box]) try { await f(); } catch (e) { say(false, `stopped`, String(e).slice(0, 200)); }
console.log(`\n${ok} YES, ${no} NO`);
