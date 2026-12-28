// Quick look before the run: can the desk use the AI, what does one call cost, and can it reach the lab?
import { LIMIT, PLAN, ask, gateway, spent } from './ai.js';
let bad = 0; const step = async (name: string, f: () => Promise<string>) => { try { console.log(`OK    ${name}: ${await f()}`); } catch (e) { bad++; console.log(`FAIL  ${name}: ${(e as Error).message}`); } };
await step('OpenRouter connector', async () => { await gateway(); return 'found, no key on this computer'; });
await step(PLAN, async () => { const r = await ask<{ shows: number }>(PLAN, 'Reply only with JSON.', [{ text: 'A calculator page runs: let a="5"; function add(b){ a = a + b; return a }. The user adds 3 (a number), then 2 (a number). What does it show? JSON: {"shows": <number>}' }]); if (Number(r.value.shows) !== 532) throw new Error(`wrong answer ${JSON.stringify(r.value)}, expected 532`); return `right answer (532), cost $${r.usd.toFixed(4)}`; });
await step('Lab', async () => { const r = await fetch(`${process.env.LAB_URL ?? 'http://lab--red-pen-lab.sprite.internal'}/health`, { signal: AbortSignal.timeout(90_000) }); if (!r.ok) throw new Error(`answered ${r.status}`); return await r.text(); });
console.log(`      spent so far: $${spent().toFixed(4)} of the $${LIMIT} limit`); process.exit(bad ? 1 : 0);
