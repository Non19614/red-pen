// Forgets what Red Pen said about one project, so the desk marks it again from the start when it opens. The money already spent stays counted.
import { load, save } from './store.js';

const s = load(process.argv[2] ?? '');
if (!s) { console.log(`FAIL  there is no project called ${process.argv[2]}`); process.exit(1); }
if (s.state === 'waiting' || s.state === 'marking') { console.log('FAIL  it is being marked now'); process.exit(1); }
Object.assign(s, { state: 'waiting', findings: [], unfilmed: [], tried: undefined, asked: undefined, brief: undefined, why: undefined });
save(s);
console.log(`OK    ${s.student}'s project will be marked from the start`);
