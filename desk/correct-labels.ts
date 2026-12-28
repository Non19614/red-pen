// One-off correction, 28 December 2026. Before this date every check could be labelled "from memory" by mistake (see PASS-MEMORY.md).
// Removes those labels from the notebook. The problems themselves were checked and stay.
import { all, save } from './store.js';

for (const s of all()) {
  if (s.addedAt > '2026-12-28T18:19:00Z') continue;
  const labels = (s.tries ?? []).filter((t) => t.memory).length + s.findings.filter((f) => f.remembered).length;
  if (!labels) continue;
  for (const t of s.tries ?? []) delete t.memory;
  for (const f of s.findings) delete f.remembered;
  s.fromMemory = 0;
  save(s);
  console.log(`${s.student}: removed ${labels} wrong memory labels`);
}
