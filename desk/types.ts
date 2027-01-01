export type Step = { do: string; css?: string; text?: string; n?: number; value?: string; keys?: string[]; ms?: number; path?: string };
export type Show = { css?: string; text?: string; n?: number };
export type Film = { title: string; show?: Show; console?: boolean; zoom?: number; good?: boolean };
export type Fake = { url: string; body: unknown };

/** What the lab saw while using a project. */
export type Use = {
  ok: boolean; failed?: string; trail: string[]; text: string; elements: string[]; popups: string[]; popupCount: number; cancelled: number;
  hidden: string[]; errors: string[]; blocked: string[]; asked: string[]; faked: string[]; shot: string; clip: string; seconds: number;
};
export type Opened = { ok: boolean; how: string; log: string; files: { path: string; text: string }[]; /** the page it opened, when the project has no first page of its own */ start?: string };

/** One thing Red Pen tries, as the teacher sees it live. */
export type Try = { text: string; state: 'next' | 'trying' | 'checking' | 'broke' | 'same' | 'fine' | 'redo' | 'fixed' | 'unsure'; memory?: boolean; /** the problem it became */ finding?: string };
/** The same clicks done again because someone pressed the button. No AI is used. */
export type Replay = { state: 'waiting' | 'running' | 'done' | 'failed'; at: string; clip?: string; why?: string };

/** The first and the newest version, run at the same time on two identical labs. No AI is used. */
export type Together = { state: 'waiting' | 'running' | 'done' | 'failed'; at: string; now?: string; before?: string; after?: string; /** how long the copy of the lab took to be ready */ seconds?: number; why?: string };

/** Where Red Pen is in its work, so the page can always say what is happening. */
export type Stage = 'cleaning' | 'reading' | 'trying' | 'judging' | 'filming';
export type Progress = { stage: Stage; since: string; startedAt: string; done?: number; of?: number };

export type Status = 'broken' | 'fixed' | 'unsure';
/** One look at a problem, at one version of the student's work. */
export type Look = { sha: string; at: string; status: Status; clip?: string; note?: string; boxVersion?: string };
/** A question for a talk with the student. It helps the teacher hear if they understand their code. It proves nothing by itself. */
export type Question = { ask: string; listenFor: string; /** another agent's message that made the tester ask this */ because?: { from: 'tester' | 'listener' | 'planner'; text: string } };
/** Why an old break was tried here. Places start at 1. A missing place means Pinecone found nothing in common in that way. */
export type Origin = {
  /** the old break, by the id it has in Pinecone and in the notebook */ id: string; at: string;
  /** how many old breaks Pinecone brought back, and how many of them fitted this project */ brought: number; fitted: number;
  /** out of how many old projects and breaks */ projects: number; breaks: number;
  /** place of the old project */ meaning?: number; words?: number; /** place of the old break itself */ code?: number;
  /** the places were worked out after the project was marked */ later?: boolean;
};
export type Finding = {
  id: string; title: string; note: string; cause: string; hint: string; expected: string; steps: Step[]; seed: number; show?: Show; console?: boolean; zoom?: number;
  status: Status; looks: Look[]; mistake?: string; boxFile?: string; /** the earlier break that made Red Pen try this */ remembered?: string; origin?: Origin;
  replay?: Replay;
  together?: Together;
  question?: Question;
  /** the closest problem of another student, by its id, added when the page asks */ alike?: string;
  /** what the student said about it, added when the page asks */ talk?: Talk;
  /** what the teacher wrote about it in the class register, added when the page asks */ notAProblem?: boolean; teacherAdds?: string;
};
/** What a spoken answer showed. The quote is always the student's own words. */
export type Heard = { level: 'explained' | 'partly' | 'not yet'; quote: string; missed: string; next?: string };
export type Turn = Heard & { ask: string; said: string; typed?: boolean };
/** One talk is one or two questions. The newest talk is kept. */
export type Talk = { at: string; tries: number; level: Heard['level']; turns: Turn[] };
/** What the page gets back. `missed` is for the teacher, so a student never gets it. */
export type Reply = { turn: Omit<Turn, 'missed'> & { missed?: string }; done: boolean; /** the next question, as sound */ sound?: string };
/** One line of what the teacher asked for, and how it went. */
export type Asked = { want: string; state: 'works' | 'partly' | 'broken' | 'missing' | 'unsure'; /** the problem that shows it */ finding?: string; /** the version it was seen in */ sha: string; /** the teacher said its problem is not a problem */ said?: boolean };
export type Submission = {
  id: string; student: string; /** added with the judge code */ guest?: boolean; repo: string; /** the branch or version in the link, if it named one */ ref?: string; sha: string; /** handed in as a zip in this Box folder */ box?: { folder: string; project: string; sha: string; /** the note for the student */ note?: string; /** the problem it asked the student to explain, and for which version */ asked?: { finding: string; sha: string }; /** the note-writer's first lines, and why the tester refused them */ opening?: { state: string; words: string; refused?: string } }; addedAt: string; state: 'waiting' | 'marking' | 'done' | 'failed'; why?: string;
  about?: string; opened?: string; tried?: number; fromMemory?: number; findings: Finding[]; unfilmed: string[]; /** the name of the teacher's brief, and how each line of it went */ brief?: string; asked?: Asked[]; fakes: Fake[]; tries?: Try[]; progress?: Progress; picture?: string; usd: number; log: { at: string; text: string }[];
};

/** What the cheating project tried, and how it went. */
export type Attempt = { what: string; result: 'stopped' | 'got in' | 'not sure'; detail: string };
export type Drill = { state: 'waiting' | 'running' | 'done' | 'failed'; at: string; now?: string; why?: string; attempts: Attempt[] };
export type Agent = 'tester' | 'listener' | 'planner';
/** One message on the board in Pinecone. */
export type Message = { id: string; from: Agent; text: string; at: string };
/** A message that another agent found and used. */
export type Used = { id: string; from: Agent; by: Agent; text: string; at: string; for: string };
export type Board = { posted: Message[]; used: Used[]; searches: number; count: Record<Agent, number> };
/** What woke the desk. */
export type Why = 'github' | 'box' | 'clock' | 'page' | 'start';
export type Wake = { at: string; why: Why; /** seconds without a tick before it */ slept: number; /** this program had to start again: it was stopped and not only frozen */ restarted: boolean; did: string[] };
export type Diary = { wakes: Wake[]; day: Partial<Record<Why, number>> & { times: number; slept: number } };
/** What is in the teacher's Box, for the page. */
export type BoxView = { at: string; /** the files at the top */ files: string[]; /** the students' folders */ folders: string[]; asked: string[]; first?: string; lesson?: string; note?: { student: string; text: string }; /** what the tester and the note-writer left for each other, newest first */ between?: { project: string; saw: string[]; draft: string; said: string } };
/** The next lesson for the class, planned from what the tester and the listener left in the shared memory. */
export type Lesson = { at: string; topic: string; why: string; students: string[]; slips: string[]; steps: { minutes: number; do: string }[]; code: string; ask: string; /** how many slips it read, how many of those came from the listener, and how many searches it made */ read: number; listener: number; searches: number; usd: number };
