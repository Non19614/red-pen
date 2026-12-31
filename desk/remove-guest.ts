// Takes a visitor's project off the page. It never touches the teacher's own students. The money it cost stays counted.
import { rmSync } from 'node:fs';
import path from 'node:path';
import { DATA, load } from './store.js';

const s = load(process.argv[2] ?? '');
if (!s) { console.log(`FAIL  there is no project called ${process.argv[2]}`); process.exit(1); }
if (!s.guest || s.state === 'waiting' || s.state === 'marking') { console.log('FAIL  only a finished project of a visitor can be removed'); process.exit(1); }
rmSync(path.join(DATA, s.id), { recursive: true });
console.log(`OK    ${s.student} is off the page`);
