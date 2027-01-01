// Box is where students without GitHub hand in their work, and where they get it back.
// It also holds the proof: one file per problem. Version 1 shows it broken. When the student sends a fix, version 2 shows the same clicks again.
import { createHash } from 'node:crypto';
import { call, connector } from './connectors.js';
import { READS } from './words.js';

const folders = new Map<string, string>();
async function folder(base: string, name: string, parent: string): Promise<string> {
  const key = `${parent}/${name}`;
  const known = folders.get(key);
  if (known) return known;
  const r = await call('POST', `${base}/2.0/folders`, { name, parent: { id: parent } });
  const id = r.json.id ?? r.json.context_info?.conflicts?.[0]?.id; // already there: use it
  if (!id) throw new Error(`Box answered ${r.status} for the folder "${name}"`);
  folders.set(key, id);
  return id;
}
const clean = (t: string) => t.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '').slice(0, 90) || 'Untitled';

const need = async () => { const base = await connector('box'); if (!base) throw new Error('Box is not connected'); return base; };
export async function projectFolder(student: string, project: string): Promise<string> {
  const base = await need();
  return folder(base, clean(project), await folder(base, clean(student), await folder(base, 'Red Pen', '0')));
}
export type Item = { id: string; name: string; sha: string; at: string };
async function items(id: string): Promise<Record<string, string>[]> {
  const r = await call('GET', `${await need()}/2.0/folders/${id}/items?fields=id,type,name,sha1,modified_at&limit=1000`);
  if (r.status >= 300) throw new Error(`Box answered ${r.status}`);
  return r.json.entries ?? [];
}
const root = async () => folder(await need(), 'Red Pen', '0');
/** The teacher's own folder, for what they asked for. It is not a student. */
export const ASKED = 'What I asked for';
export const askedFolder = async () => folder(await need(), ASKED, await root());
/** Where the tester and the note-writer leave files for each other. For the teacher's eyes: it is not shared with students. */
export const BETWEEN = 'Between the agents';
export const betweenFolder = async () => folder(await need(), BETWEEN, await root());
/** A file in a folder, found by its name and read from Box. */
export async function readFrom(parent: string, name: string): Promise<string> {
  const plain = name.replace(/[\\/:*?"<>|]+/g, ' ');
  const f = (await items(parent)).find((e) => e.type === 'file' && e.name === plain);
  if (!f) throw new Error(`"${plain}" is not in Box`);
  return new TextDecoder().decode(await fetchFile(f.id));
}
/** The assignments, newest first. Text, PDF and Word files: `words.ts` reads them. */
export const briefs = async (): Promise<{ id: string; name: string }[]> => (await items(await askedFolder())).filter((e) => e.type === 'file' && READS.test(e.name)).sort((a, b) => (b.modified_at ?? '').localeCompare(a.modified_at ?? '')).map(({ id, name }) => ({ id, name }));
/** Saves the teacher's own summary at the top of the Red Pen folder. */
export const leaveReport = async (text: string): Promise<string> => leaveNote(await root(), 'Who to see first.txt', text);
/** What is at the top of the Red Pen folder. */
export async function top(): Promise<{ files: { id: string; name: string }[]; folders: string[] }> {
  const list = await items(await root());
  return { files: list.filter((e) => e.type === 'file').map(({ id, name }) => ({ id, name })), folders: list.filter((e) => e.type === 'folder').map((e) => e.name) };
}
/** One file at the top of the Red Pen folder, found by its name. */
export async function inRoot(name: string): Promise<{ id: string; sha: string } | undefined> {
  const f = (await items(await root())).find((e) => e.type === 'file' && e.name === name);
  return f && { id: f.id, sha: f.sha1 };
}
/** Saves it, or its next version. Gives back the fingerprint Box has for it, so a change by the teacher is noticed. */
export async function keepInRoot(name: string, data: Uint8Array): Promise<string> {
  await leaveNote(await root(), name, data, (await inRoot(name))?.id);
  return createHash('sha1').update(data).digest('hex');
}
export const leaveLesson = async (text: string): Promise<string> => leaveNote(await root(), 'Next lesson.txt', text);
export const studentFolders = async (): Promise<{ id: string; name: string }[]> => (await items(await root())).filter((e) => e.type === 'folder' && e.name !== ASKED && e.name !== BETWEEN).map(({ id, name }) => ({ id, name }));
export const zips = async (id: string): Promise<Item[]> => (await items(id)).filter((e) => e.type === 'file' && /\.zip$/i.test(e.name) && /^[0-9a-f]{40}$/.test(e.sha1)).map((e) => ({ id: e.id, name: e.name, sha: e.sha1, at: e.modified_at }));
export async function fetchFile(id: string): Promise<Uint8Array> {
  const r = await fetch(`${await need()}/2.0/files/${id}/content`, { signal: AbortSignal.timeout(120_000) });
  if (!r.ok) throw new Error(`Box answered ${r.status}`);
  if (Number(r.headers.get('content-length')) > 40_000_000) throw new Error('This zip is larger than 40 MB');
  return new Uint8Array(await r.arrayBuffer());
}
/** Saves a file, or the next version of it. Gives back its id. */
export async function leaveNote(parent: string, title: string, text: string | Uint8Array, existing?: string): Promise<string> {
  const base = await need();
  const name = title.replace(/[\\/:*?"<>|]+/g, ' ');
  const send = (url: string, attributes: object) => { const f = new FormData(); f.append('attributes', JSON.stringify(attributes)); f.append('file', new Blob([text as never]), name); return call('POST', url, f); };
  let r = await send(`${base}/upload/files/${existing ? `${existing}/` : ''}content`, existing ? { name } : { name, parent: { id: parent } });
  if (r.status === 409 && r.json.context_info?.conflicts?.id) r = await send(`${base}/upload/files/${r.json.context_info.conflicts.id}/content`, { name });
  if (!r.json.entries?.[0]) throw new Error(`Box answered ${r.status}`);
  return r.json.entries[0].id;
}
/** Saves a clip, as a new file or as the next version of an existing one. */
export async function keep(student: string, project: string, title: string, clip: Uint8Array, existing?: string): Promise<{ file: string; version: string } | undefined> {
  const base = await connector('box');
  if (!base) return undefined;
  const ext = clip[4] === 0x66 && clip[5] === 0x74 ? 'mp4' : 'webm';
  const name = `${clean(title)}.${ext}`;
  const parent = await projectFolder(student, project);
  const send = (url: string, attributes: object) => {
    const f = new FormData();
    f.append('attributes', JSON.stringify(attributes)); // Box wants the details before the file
    f.append('file', new Blob([clip as never]), name);
    return call('POST', url, f);
  };
  let r = existing ? await send(`${base}/upload/files/${existing}/content`, { name }) : await send(`${base}/upload/files/content`, { name, parent: { id: parent } });
  if (r.status === 409 && r.json.context_info?.conflicts?.id) r = await send(`${base}/upload/files/${r.json.context_info.conflicts.id}/content`, { name });
  const e = r.json.entries?.[0];
  if (!e) throw new Error(`Box answered ${r.status}`);
  return { file: e.id, version: e.file_version?.id ?? '1' };
}
