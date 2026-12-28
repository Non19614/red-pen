// Prints what Red Pen tried, found and spent, one student after another. Reads its own notebook; asks no AI.
import { all } from './store.js';

const SIGN = { next: '.', trying: '.', checking: '.', broke: 'x', same: '=', fine: ' ', redo: '~', fixed: 'v', unsure: '?' };
let usd = 0;
for (const s of all().reverse()) {
  usd += s.usd;
  console.log(`\n${s.student}  ${s.repo}  ${s.sha.slice(0, 7)}  ${s.state}${s.why ? `: ${s.why}` : ''}  $${s.usd.toFixed(3)}`);
  for (const l of s.log) if (/emember|memory|Box/.test(l.text)) console.log(`   ${l.text}`);
  for (const t of s.tries ?? []) console.log(`   [${SIGN[t.state]}] ${t.memory ? '(memory) ' : ''}${t.text}`);
  for (const f of s.findings) console.log(`   FOUND ${f.status}: ${f.title}${f.remembered ? `\n         tried because of: ${f.remembered}` : ''}\n         kind: ${f.mistake ?? '-'}`);
  for (const u of s.unfilmed) console.log(`   NOT SHOWN IN A CLIP: ${u}`);
}
console.log(`\nSpent on these students: $${usd.toFixed(2)}`);
