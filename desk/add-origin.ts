// One-off, 29 December 2026: explains breaks that memory led to before Red Pen kept the reasons.
// Opens the version that was marked, asks Pinecone the same question again, and writes down the places. No AI is used. Safe to run again.
// Breaks learned after this project was marked are left out, because Pinecone could not have brought them back then.
import { download } from './github.js';
import * as lab from './lab.js';
import * as memory from './memory.js';
import { cleanLab } from './reset.js';
import { all, load, save } from './store.js';

for (const s of all()) {
  const wanted = s.findings.filter((f) => f.remembered && (!f.origin || process.env.AGAIN));
  if (!wanted.length) continue;
  const said = s.log.map((l) => l.text.match(/Remembered (\d+) old problems, (\d+) fit here/)).find(Boolean);
  const later = all().filter((x) => x.addedAt > s.addedAt).map((x) => x.repo);
  await cleanLab();
  const opened = await lab.open(await download(s.repo, s.findings[0].looks[0].sha));
  const first = await lab.use(`${s.id}-origin`, [], 1, s.fakes);
  const like = memory.question(s.repo, first.text);
  const code = memory.codeWords(opened.files.map((f) => f.text).join('\n'));
  const now = await memory.recall(like, code, s.repo);
  for (const f of wanted) {
    const old = all().filter((x) => x.addedAt < s.addedAt).flatMap((x) => x.findings).find((x) => x.title === f.remembered);
    if (!old || !said) { console.log(`FAIL  ${s.student}: the old break or the log line is missing`); continue; }
    const places = await memory.why(old.id, like, code, [s.repo, ...later]);
    if (!places) { console.log(`FAIL  ${s.student}: Pinecone no longer has this break`); continue; }
    const fresh = load(s.id)!; // someone may have pressed a button meanwhile
    fresh.findings.find((x) => x.id === f.id)!.origin = { id: old.id, at: new Date().toISOString(), brought: Number(said[1]), fitted: Number(said[2]), ...places, later: true };
    save(fresh);
    console.log(`OK    ${s.student}: "${f.title}"\n      came from: ${old.title}\n      ${JSON.stringify(places)}\n      brought back by today's full search too: ${now.some((r) => r.id === old.id) ? 'yes' : 'no'}`);
  }
}
