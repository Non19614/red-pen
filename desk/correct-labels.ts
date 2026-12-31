// One-off correction, 28 December 2026. Before this date every check could be labelled "from memory" by mistake (see results/PASS-MEMORY.md).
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

// One-off correction, 29 December 2026. After the student's fix this fault shows 25:00, but the title still said 00:06 (see results/REPEAT.md).
// Red Pen now updates the title by itself when a fault is still there in a new version.
for (const s of all()) {
  const f = s.findings.find((x) => x.id === '9bf71abc' && x.title.endsWith('shows the Pomodoro time 00:06'));
  if (!f) continue;
  f.title = f.title.replace('00:06', '25:00');
  save(s);
  console.log(`${s.student}: corrected one title`);
}
