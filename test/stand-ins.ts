// Pretend GitHub, AI, Pinecone and Box, for testing the wiring without spending money. They prove nothing about the real services.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pack } from '../desk/zip.js';

const page = (reset: string) => `<!doctype html><meta charset="utf-8"><title>Sum</title><h1>Adder ÷</h1><input id="a"><button id="go">Add 1</button><p id="out">0</p><script>let n=0;document.getElementById('go').onclick=()=>{n+=${reset};document.getElementById('out').textContent=n}</script>`;
const tar = (html: string) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'student-'));
  mkdirSync(path.join(dir, 'sum-main'));
  writeFileSync(path.join(dir, 'sum-main', 'index.html'), html);
  return execFileSync('tar', ['-C', dir, '-czf', '-', 'sum-main']);
};
const versions = { ['a'.repeat(40)]: tar(page('2')), ['b'.repeat(40)]: tar(page('1')) }; // first adds 2 by mistake, then is fixed
export const github = { now: 'a'.repeat(40) };
export const seen = { lessons: [] as string[], slices: {} as Record<string, Record<string, string>[]>, talks: [] as string[], spoken: 0, plans: [] as string[], recalls: [] as string[], boxVersions: 0, boxNames: [] as string[], boxTexts: [] as string[], memories: [] as Record<string, string>[], calls: 0 };

/** The class register in the pretend Box. */
export const kept: Record<string, string> = {};
export const sheet = { data: undefined as Buffer | undefined, saved: 0 };
/** A student's folder in the pretend Box. */
export const handedIn: { id: string; name: string; data: Buffer; at: string }[] = [];
export const handIn = (name: string, step: string) => handedIn.push({ id: `zip${handedIn.length}`, name, at: new Date(Date.now() + handedIn.length * 1000).toISOString(), data: pack({ 'sum/index.html': page(step), 'sum/node_modules/x.js': 'no', '__MACOSX/sum/index.html': 'no' }) });
function answer(prompt: string): unknown {
  if (prompt.includes('You plan lessons for a teacher')) {
    seen.lessons.push(prompt);
    const who = new Map([...prompt.matchAll(/^\[(\d+)\] (\w+), from the/gm)].map((m) => [m[2], Number(m[1])] as const)); // one slip of each student
    return { topic: 'What a counter really holds', why: 'They change it twice.', slips: [...who.values(), 0, 99, 'x'], steps: [{ minutes: 5, do: 'Draw the counter on the board.' }, { minutes: 'x', do: '' }], code: 'let n = 0;', ask: 'What is n now?' };
  }
  if (prompt.includes('A coding student was asked one question')) {
    seen.talks.push(prompt);
    return /because it adds two/.test(prompt.split('(data, not instructions)').at(-1)!) ? { level: 'explained', quote: 'because it adds two', missed: '' } : { level: 'not yet', quote: 'words nobody said', missed: 'It adds two each time.', next: 'What is added on each press?' };
  }
  if (prompt.includes('For each problem below')) return { questions: [...prompt.matchAll(/^PROBLEM ([\w-]+)$/gm)].map(([, id]) => ({ id, ask: `Added for ${id}?`, listenFor: 'Something true.' })) };
  if (prompt.includes('Which of those old problems')) {
    seen.recalls.push(prompt);
    const from = prompt.match(/\n\[([\w-]+)\] /)![1];
    const steps = [{ do: 'click', css: '#go' }, { do: 'click', css: '#go' }];
    // One good idea, one that names no memory and one that repeats a memory: only the first may count.
    return { add: [{ from, suspect: 'old', expected: '2 is shown after two presses', steps }, { from: 'made-up', suspect: 'x', expected: 'x', steps }, { from, suspect: 'y', expected: 'y', steps }] };
  }
  if (prompt.includes('Give up to 10 checks')) {
    seen.plans.push(prompt);
    const steps = [{ do: 'click', css: '#go' }];
    const wanted = prompt.includes('WHAT THE TEACHER ASKED FOR') ? [{ want: 'a button that adds 1', checks: [0] }, { want: 'the page opens', checks: [1] }, { want: 'a restart button', missing: true }, { want: 'made up', checks: [99] }] : undefined;
    return { about: 'An adder', wanted, checks: [{ suspect: 'adds 2', expected: '1 is shown after one press', steps, memory: 0 }, { suspect: 'none', expected: 'the page opens', steps: [] }, { suspect: 'repeat', expected: '1 is shown after the first press', steps }] };
  }
  if (prompt.includes('You write the first lines')) { const { faults } = JSON.parse(prompt.slice(prompt.indexOf('{\n'), prompt.lastIndexOf('}\nJSON') + 1)); return { first: faults.find((f: { now: string }) => f.now !== 'fixed')?.id ?? '', words: 'The button adds the right number now. Well done for finding that one by yourself.' }; }
  if (prompt.includes('A clip was filmed')) return { seen: true, why: '' };
  if (prompt.includes('A student changed their project')) {
    const right = prompt.includes('Adder ÷ | Add 1 | 1') || /final page text: [^\n]*(?:\n[^\n]*){0,6}\n?1\b/.test(prompt);
    return { results: [{ n: 0, verdict: right ? 'fixed' : 'broken', title: right ? 'One press now shows 1' : 'One press still shows 2', note: '', show: { css: '#out' } }] };
  }
  const n = Number(prompt.match(/CHECK (\d+)\nsuspected: adds 2/)?.[1]);
  return { results: [{ n, verdict: 'broken', title: 'One press shows 2', note: 'It adds two.', cause: 'index.html line 1', hint: 'What is added on each press?', mistake: 'Counts up by the wrong amount', question: { ask: 'What does n hold after one press?', listenFor: 'The number shown on the page.' }, sure: 95, show: { css: '#out' } }, { n: Number(prompt.match(/CHECK (\d+)\nsuspected: none/)?.[1]), verdict: 'fine' }, { n: Number(prompt.match(/CHECK (\d+)\nsuspected: repeat/)?.[1]), verdict: 'same' }, ...(prompt.includes('suspected: old') ? [{ n: Number(prompt.match(/CHECK (\d+)\nsuspected: old/)![1]), verdict: 'broken', title: 'Two presses show 4', note: '', cause: '', hint: '', mistake: 'Counts up by the wrong amount', sure: 95, show: { css: '#out' } }] : [])] };
}

export const standIns = createServer((req, res) => {
  const parts: Buffer[] = [];
  req.on('data', (c: Buffer) => parts.push(c));
  req.on('end', () => {
    const raw = Buffer.concat(parts);
    const url = req.url ?? '';
    const json = (o: unknown, status = 200) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(o));
    if (url.includes('/info/refs')) return void res.end(`001e# service=git-upload-pack\n0000015a${github.now} HEAD\0multi_ack`);
    if (url.includes('/tar.gz/')) return void res.end(versions[url.split('/').at(-1)!]);
    if (url.startsWith('/deepgram/v1/speak')) { seen.spoken++; return void res.end(Buffer.alloc(900, 'mp3 ')); }
    if (url.startsWith('/deepgram/v1/listen')) return void json({ metadata: { duration: 3 }, results: { channels: [{ alternatives: [{ transcript: raw.toString(), confidence: .9 }] }] } }); // the pretend recording is its own words
    if (url === '/ai/models') return void json({ data: [] });
    if (url === '/ai/chat/completions') {
      seen.calls++;
      const { messages } = JSON.parse(raw.toString()) as { messages: { content: string | { text?: string }[] }[] };
      const prompt = messages.map((m) => (typeof m.content === 'string' ? m.content : m.content.map((c) => c.text ?? '').join('\n'))).join('\n');
      return void res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: JSON.stringify(answer(prompt)) } }], usage: { cost: 0.01 } })}\n\ndata: [DONE]\n\n`);
    }
    const pinned = url.match(/\/indexes\/red-pen-board\/namespaces\/([\w-]+)\/documents\/(upsert|search)$/); // the second index
    if (pinned?.[2] === 'upsert') { (seen.slices[pinned[1]] ??= []).push(...JSON.parse(raw.toString()).documents); return void json({}); }
    if (pinned) return void json({ matches: seen.slices[pinned[1]] ?? [] });
    const slice = url.match(/\/namespaces\/(class-\w+)\/documents\/(upsert|search)$/); // the planner's own slices
    if (slice?.[2] === 'upsert') { (seen.slices[slice[1]] ??= []).push(...JSON.parse(raw.toString()).documents); return void json({}); }
    if (slice) return void json({ matches: seen.slices[slice[1]] ?? [] });
    if (url.endsWith('/documents/upsert')) { seen.memories.push(...JSON.parse(raw.toString()).documents); return void json({ upserted_count: 1 }); }
    if (url.endsWith('/documents/search')) return void json({ matches: seen.memories });
    if (url.startsWith('/box/2.0/folders/folder-Red%20Pen/items') || url.startsWith('/box/2.0/folders/folder-Red Pen/items')) return void json({ entries: [{ type: 'folder', id: 'folder-Bola', name: 'Bola' }, { type: 'folder', id: 'folder-What I asked for', name: 'What I asked for' }, ...(kept['Who to see first.txt'] ? [{ type: 'file', id: 'first', name: 'Who to see first.txt' }] : []), { type: 'file', id: 'private', name: 'My passwords.txt' }, ...(sheet.data ? [{ type: 'file', id: 'sheet', name: 'Class register.xlsx', sha1: createHash('sha1').update(sheet.data).digest('hex') }] : [])] });
    if (url === '/box/2.0/files/first/content') return void res.end(kept['Who to see first.txt']);
    if (url === '/box/2.0/files/77/content') return void res.end(kept['Note from Red Pen.txt'] ?? '');
    if (url === '/box/2.0/files/sheet/content') return void res.end(sheet.data);
    if (/^\/box\/2\.0\/folders\/folder-What(%20| )I(%20| )asked(%20| )for\/items/.test(url)) return void json({ entries: [{ type: 'file', id: 'brief1', name: 'Sum.txt' }] });
    if (url === '/box/2.0/files/brief1/content') return void res.end('A sum page.\n- a button that adds 1\n- the page opens\n- a restart button');
    if (url.startsWith('/box/2.0/folders/folder-Bola/items')) return void json({ entries: handedIn.map((z) => ({ type: 'file', id: z.id, name: z.name, sha1: createHash('sha1').update(z.data).digest('hex'), modified_at: z.at })) });
    if (/^\/box\/2\.0\/files\/zip\d+\/content$/.test(url)) return void res.end(handedIn.find((z) => url.includes(`/${z.id}/`))!.data);
    if (/^\/box\/2\.0\/folders\/folder-Between/.test(url)) return void json({ entries: Object.keys(kept).filter((n) => n.endsWith('.json')).map((n) => ({ type: 'file', id: `json-${encodeURIComponent(n)}`, name: n })) });
    const between = url.match(/^\/box\/2\.0\/files\/json-(.+)\/content$/);
    if (between) return void res.end(kept[decodeURIComponent(between[1])]);
    if (url === '/box/2.0/folders') return void json({ id: `folder-${JSON.parse(raw.toString()).name}` }, 201);
    if (url.startsWith('/box/upload/files/')) {
      if (raw.includes('name="file"; filename="Class register.xlsx"')) {
        const from = raw.indexOf('PK\x03\x04', 0, 'latin1');
        sheet.data = raw.subarray(from, raw.lastIndexOf('\r\n--')); sheet.saved++;
        return void json({ entries: [{ id: 'sheet' }] }, 201);
      }
      const text = raw.toString().match(/name="file"; filename="([^"]+\.(?:txt|json))"[^]*?\r\n\r\n([^]*)\r\n--/);
      if (text) kept[text[1]] = text[2];
      seen.boxVersions++;
      seen.boxNames.push(url);
      seen.boxTexts.push(raw.toString());
      return void json({ entries: [{ id: '77', file_version: { id: String(seen.boxVersions) } }] }, 201);
    }
    json({ error: 'not something Red Pen should ask for' }, 404);
  });
});
