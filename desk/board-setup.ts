// Makes the message board in Pinecone, once, and pins what the three agents already know on it. No AI model is asked.
import { BOARD, AGENTS, everything, pin, readOthers } from './board.js';
import { call, connector } from './connectors.js';
import { lastLesson } from './lesson.js';
import { all } from './store.js';
import { withTalks } from './talk.js';

const V = { 'X-Pinecone-Api-Version': '2026-10' };
const base = await connector('pinecone');
if (!base) { console.log('STOPPED: no Pinecone connector'); process.exit(1); }
const list = await call('GET', `${base}/indexes`, undefined, V);
if (list.status !== 200) { console.log(`STOPPED: Pinecone answered ${list.status}`); process.exit(1); }
if (!(list.json.indexes ?? []).some((i: { name: string }) => i.name === BOARD)) {
  const made = await call('POST', `${base}/indexes`, { name: BOARD, deployment: { deployment_type: 'managed', cloud: 'aws', region: 'us-east-1' }, read_capacity: { mode: 'OnDemand' }, deletion_protection: 'disabled', schema: { fields: { message: { type: 'string', full_text_search: { language: 'en' }, embed: {} } } } }, V);
  if (made.status >= 300) { console.log(`STOPPED: the board could not be made: ${made.status} ${JSON.stringify(made.json).slice(0, 300)}`); process.exit(1); }
  console.log('OK    a second Pinecone index was made for the message board');
}
for (let i = 0; i < 60; i++) { const d = await call('GET', `${base}/indexes/${BOARD}`, undefined, V); if (d.json.status?.ready) break; await new Promise((done) => setTimeout(done, 2000)); }
const now = everything(all().map(withTalks), lastLesson());
const wrote = await Promise.all(AGENTS.map((a) => pin(a, now[a]))); // all three at the same moment, each in its own slice
console.log(`OK    pinned: ${AGENTS.map((a, i) => `${a} ${wrote[i]}`).join(', ')}`);
const ask = now.tester[0]?.text;
let seen = 0;
for (let i = 0; ask && i < 20 && !seen; i++) { seen = (await readOthers('planner', ask)).length; if (!seen) await new Promise((done) => setTimeout(done, 2000)); }
console.log(ask && !seen ? 'FAIL  what was pinned could not be read back' : `OK    another agent can read it: ${seen} messages`);
if (ask && !seen) process.exit(1);
