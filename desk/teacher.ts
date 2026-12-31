// What Red Pen tells its teacher first: who to see, what to teach everybody, and what it did by itself. Worked out from its own notebook, without AI.
import { sharedMistakes } from './class.js';
import type { Finding, Lesson, Submission } from './types.js';

export type Deed = { at: string; id: string; student: string; text: string };
export type Report = {
  teacher: string;
  start?: { id: string; student: string; finding?: string; why: string[] };
  lesson?: { mistake: string; students: string[] };
  canWait: string[];
  did: Deed[];
  memory: { breaks: number; projects: number; tried: number; brokeAgain: number };
  /** when it last looked for new work by itself */ lookedAt?: string;
  /** how often in the last 24 hours, and how often while nobody had the page open */ looks?: { times: number; alone: number };
};
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const left = (s: Submission) => s.findings.filter((f) => f.status !== 'fixed' && !f.notAProblem);
const project = (s: Submission) => s.repo.split('/')[1].replace(/[-_]+/g, ' ');

export function report(all: Submission[], teacher: string, lookedAt?: string, looks?: Report['looks'], planned?: Lesson): Report {
  const own = all.filter((s) => !s.guest);
  const shared = sharedMistakes(own).filter((m) => m.students.length > 1);
  const common = (s: Submission) => new Set(shared.filter((m) => left(s).some((f) => f.mistake?.toLowerCase() === m.mistake.toLowerCase())).map((m) => m.mistake)).size;
  const unmet = (s: Submission) => (s.asked ?? []).filter((a) => a.state === 'broken' || a.state === 'missing').length;
  // Most things the teacher asked for and did not get, then most to fix, then most mistakes that others make too.
  const order = own.filter((s) => s.state === 'done' && left(s).length + unmet(s) > 0).sort((a, b) => unmet(b) - unmet(a) || left(b).length - left(a).length || common(b) - common(a) || a.addedAt.localeCompare(b.addedAt));
  const first = order[0];
  const why: string[] = [];
  if (first) {
    if (unmet(first)) why.push(`${many(unmet(first), 'thing')} you asked for ${unmet(first) === 1 ? 'is' : 'are'} missing or broken.`);
    const n = left(first).length;
    if (n) why.push(`${many(n, 'thing')} to fix${order.every((s) => s === first || left(s).length < n) ? ', the most in the class' : ''}.`);
    if (common(first)) why.push(`${common(first) === 1 ? '1 mistake' : `${common(first)} mistakes`} here that other students make too.`);
    const stuck = left(first).filter((f) => f.talk && f.talk.level !== 'explained').length;
    if (stuck) why.push(`Could not fully explain ${stuck === 1 ? 'one of these' : `${stuck} of these`} out loud yet.`);
  }
  // The planner's lesson if there is one, so every page and file names the same lesson. Before that, the mistake most students make.
  const most = shared.find((m) => m.stillBroken > 0);
  const lesson = planned ? { mistake: planned.topic, students: planned.students } : most && { mistake: most.mistake, students: most.students };
  return {
    teacher,
    start: first && { id: first.id, student: first.student, finding: clearest(first)?.id, why },
    lesson,
    canWait: own.filter((s) => s.state === 'done' && !order.includes(s)).map((s) => s.student),
    did: own.flatMap((s) => [...deeds(s), ...listened(s)]).sort((a, b) => b.at.localeCompare(a.at)),
    memory: {
      breaks: own.reduce((n, s) => n + s.findings.length, 0), projects: own.filter((s) => s.findings.length).length,
      tried: own.reduce((n, s) => n + (s.fromMemory ?? 0), 0), brokeAgain: own.reduce((n, s) => n + s.findings.filter((f) => f.origin || f.remembered).length, 0),
    },
    lookedAt, looks,
  };
}
/** The problem that is quickest to understand: a sum with a wrong answer if there is one, otherwise the shortest one that was filmed. */
function clearest(s: Submission): Finding | undefined {
  const filmed = left(s).filter((f) => f.looks.some((l) => l.clip));
  return filmed.find((f) => /^\d+( [-+x×*/÷] \d+)+ = shows \S+ instead of \S+$/.test(f.title)) ?? filmed.find((f) => /= shows \S+ instead of \S+$/.test(f.title)) ?? [...filmed].sort((a, b) => a.title.length - b.title.length)[0] ?? left(s)[0];
}
/** One line for each time it worked on a project, read back from its own log. */
function deeds(s: Submission): Deed[] {
  const out: Deed[] = [];
  const said = new Map<string, Deed>(); // the teacher's words that still stand
  let run: { at: string; text: string }[] = [];
  let came = '';
  for (const l of s.log) {
    if (/^(Came in|A new zip came in) through Box/.test(l.text)) came = l.text;
    if (l.text.startsWith('Asked the student to explain')) out.push({ at: l.at, id: s.id, student: s.student, text: `Asked ${s.student} to explain one part of their ${project(s)}, with a link in their Box folder.` });
    const mine = l.text.match(/^Teacher (says|adds to the note): ([^]*)/);
    if (mine?.[1] === 'says') {
      const about = mine[2].match(/“([^]*)”/)?.[1] ?? '';
      if (/after all$/.test(mine[2])) said.delete(about);
      else said.set(about, { at: l.at, id: s.id, student: s.student, text: `You said that “${about}” is not a problem for ${s.student}. I took it out of their note.` });
    } else if (mine) said.set('words', { at: l.at, id: s.id, student: s.student, text: `Put your own words in ${s.student}’s note.` });
    if (l.text === 'Teacher took their words out of the note') said.delete('words');
    if (l.text === 'Opened a clean lab') run = [];
    run.push(l);
    if (l.text !== 'Done') continue;
    const count = (what: RegExp) => run.filter((x) => what.test(x.text)).length;
    const minutes = Math.max(1, Math.round((Date.parse(l.at) - Date.parse(run[0].at)) / 60_000));
    const [found, fixed, still, tried] = [count(/^Found: /), count(/^Fixed: /), count(/^(Still broken|Not sure, please look): /), count(/^Trying: /)];
    const again = count(/^A new version came in/) > 0;
    const parts = again
      ? [`${came.startsWith('A new zip') ? 'Saw a new zip in Box' : 'Saw a new version'} of ${s.student}’s ${project(s)} and did the same clicks again: ${fixed} fixed, ${still} still broken.`]
      : [`Used ${s.student}’s ${project(s)} for ${many(minutes, 'minute')}: tried ${many(tried, 'thing')} and ${found ? `filmed ${many(found, 'problem')}` : 'saw nothing wrong'}.`];
    if (count(/^Checked it against what you asked for/)) parts.push('Checked it against what you asked for.');
    if (count(/^Left a note for the student/)) parts.push('Left the student a note.');
    out.push({ at: l.at, id: s.id, student: s.student, text: parts.join(' ') });
    came = '';
  }
  return [...out, ...said.values()];
}
const HOW = { explained: 'and they explained it', partly: 'and they explained part of it', 'not yet': 'and they could not explain it yet' } as const;
/** One line for each question a student answered. */
const listened = (s: Submission): Deed[] => s.findings.flatMap((f) => (f.talk ? [{ at: f.talk.at, id: `${s.id}/${f.id}`, student: s.student, text: `${f.talk.turns.every((t) => t.typed) ? 'Read' : 'Listened to'} ${s.student}’s answer about their ${project(s)}: “${f.talk.turns[0].ask.replace(/`/g, '')}”, ${HOW[f.talk.level]}.` }] : []));
/** The same thing for the ear: short, and only what the teacher needs before a class. */
export function aloud(r: Report): string {
  return [`Hello ${r.teacher}.`, r.start ? `Start with ${r.start.student}. ${r.start.why.join(' ')}` : 'Nobody needs you right now.', r.lesson ? `One lesson would help ${r.lesson.students.length} students: ${r.lesson.mistake}.` : '', r.canWait.length ? `${r.canWait.join(', ')} can wait.` : '', r.did[0] ? `The last thing I did: ${r.did[0].text}` : ''].filter(Boolean).join(' ');
}
/** The same thing in words, for a file in the teacher's Box. */
export function inWords(r: Report): string {
  const lines = [`Hello ${r.teacher},`, ''];
  if (r.start) lines.push(`Start with ${r.start.student}.`, ...r.start.why.map((w) => `  - ${w}`), '');
  else lines.push('Nobody needs you right now.', '');
  if (r.lesson) lines.push(`One lesson would help ${r.lesson.students.length} students: ${r.lesson.mistake}`, `  ${r.lesson.students.join(', ')}`, '');
  if (r.canWait.length) lines.push(`Can wait: ${r.canWait.join(', ')}`, '');
  if (r.did.length) lines.push('What I did last:', ...r.did.slice(0, 8).map((d) => `  - ${d.at.slice(0, 16).replace('T', ' ')} UTC. ${d.text}`), '');
  lines.push('I am a computer program and I can be wrong. The clips are in each student’s folder.', '', 'Red Pen');
  return `${lines.join('\n')}\n`;
}
