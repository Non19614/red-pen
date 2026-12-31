// The test behind results/PASS-AGENTS.md: the three agents write in one Pinecone index at the same time, with the real lab, Pinecone and Deepgram. No AI model is asked.
// It has a slice of its own, so the class's memory is not touched.
const SPACE = `agents-test-${Date.now().toString(36)}`; // new each time, so nothing is left over from an earlier run
process.env.MEMORY_SPACE = SPACE;
const { call, connector } = await import('./connectors.js');
const { INDEX, nearIdeas } = await import('./memory.js');
const { share, slips } = await import('./lesson.js');
const { all, load } = await import('./store.js');
const { hear, speak } = await import('./voice.js');
const { withTalks } = await import('./talk.js');

let bad = 0;
const say = (ok: boolean, t: string) => { if (!ok) bad++; console.log(`${ok ? 'PASS  ' : 'FAILED'}  ${t}`); };
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));
const DESK = 'http://localhost:8080';
const t0 = Date.now();
const now = () => (Date.now() - t0) / 1000;
type Job = { who: string; from: number; to: number };
const jobs: Job[] = [];
const run = async <T>(who: string, what: string, f: () => Promise<T>): Promise<T> => { const from = now(); const r = await f(); jobs.push({ who, from, to: now() }); console.log(`  ${from.toFixed(1).padStart(6)} to ${now().toFixed(1).padStart(6)} s  ${who.padEnd(8)}  ${what}`); return r; };
const wipe = async () => { const base = await connector('pinecone'); const r = await call('DELETE', `${base}/indexes/${INDEX}/namespaces/${SPACE}-ideas`, undefined, { 'X-Pinecone-Api-Version': '2026-10' }).catch(() => ({ status: 0 })); console.log(r.status >= 200 && r.status < 300 ? 'Its own slice in Pinecone was removed again.' : `Its own slice in Pinecone, ${SPACE}-ideas, could not be removed (${r.status}). Nothing reads it.`); };

const open = slips(all().map(withTalks)).filter((s) => s.from === 'tester');
const mine = open.slice(0, 3); // three problems the tester breaks again now, on the real lab
const rest = open.slice(3); // what the class already had
if (rest.length < 6) { console.log('FAILED  the class has too few open problems for this test'); process.exit(1); }
const at = (id: string) => all().find((s) => s.findings.some((f) => f.id === id))!;
await share(rest.map((s) => ({ ...s, id: `old-${s.id}` })));
const wrote: string[] = [];
let testing = true;
let seenLive: { id: string; at: number } | undefined;

const tester = async () => {
  for (const s of mine) {
    const sub = at(s.id);
    await run('tester', `did the clicks of ${sub.student} again in the lab`, async () => {
      const r = await fetch(`${DESK}/api/submissions/${sub.id}/replay/${s.id}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
      if (!r.ok) throw new Error(`the desk said ${r.status}: ${await r.text()}`);
      for (let i = 0; i < 150; i++) { await pause(2000); const f = load(sub.id)!.findings.find((x) => x.id === s.id)!; if (f.replay?.state === 'done') return; if (f.replay?.state === 'failed') throw new Error(f.replay.why); }
      throw new Error('the lab did not finish');
    });
    await run('tester', 'wrote it in Pinecone', () => share([{ ...s, id: `new-${s.id}` }]));
    wrote.push(`new-${s.id}`);
  }
  testing = false;
};
const listener = async () => {
  for (const s of mine) {
    const q = load(at(s.id).id)!.findings.find((x) => x.id === s.id)!.question!;
    const words = await run('listener', 'heard a computer voice with Deepgram', async () => (await hear(await speak(q.ask), 'audio/mpeg', [])).text);
    await run('listener', 'wrote what it heard in Pinecone', () => share([{ ...s, id: `heard-${s.id}`, from: 'listener', idea: `Could not explain: ${words}` }]));
    wrote.push(`heard-${s.id}`);
    await pause(4000);
  }
};
const planner = async () => {
  for (let i = 0; testing; i++) {
    const s = open[i % open.length];
    const near = await nearIdeas(s.idea, 15);
    jobs.push({ who: 'planner', from: now(), to: now() });
    const fresh = near.find((id) => id.startsWith('new-'));
    if (fresh && testing && !seenLive) { seenLive = { id: fresh, at: now() }; console.log(`  ${now().toFixed(1).padStart(16)} s  planner   found the tester's ${fresh}, while the tester was still working`); }
    await pause(300);
  }
};
try {
  await Promise.all([tester(), listener(), planner()]);
  const work = jobs.filter((j) => j.who === 'tester');
  const [from, to] = [work[0].from, work.at(-1)!.to];
  const during = (who: string) => jobs.filter((j) => j.who === who && j.from >= from && j.to <= to).length;
  say(during('listener') >= 3 && during('planner') >= 10, `A1 while the tester worked (${(to - from).toFixed(0)} s), the listener finished ${during('listener')} jobs and the planner made ${during('planner')} searches`);
  const missing = new Set(wrote);
  for (let i = 0; i < 20 && missing.size; i++) { for (const s of mine) for (const id of await nearIdeas(s.idea, 40)) missing.delete(id); if (missing.size) await pause(2000); }
  say(wrote.length === 6 && !missing.size, `A2 ${wrote.length - missing.size} of ${wrote.length} things written by the tester and the listener are in Pinecone`);
  say(!!seenLive, `A3 the planner found a break the tester had just written, before the tester was done${seenLive ? `, after ${seenLive.at.toFixed(0)} s` : ''}`);
} catch (e) { say(false, `it stopped: ${(e as Error).message}`); }
await wipe();
console.log(bad ? `${bad} FAILED` : 'All passed.');
process.exit(bad ? 1 : 0);
