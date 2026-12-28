// Box holds the proof: one file per problem. Version 1 shows it broken. When the student sends a fix, version 2 shows the same clicks again.
import { call, connector } from './connectors.js';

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

/** Saves a clip, as a new file or as the next version of an existing one. */
export async function keep(student: string, project: string, title: string, clip: Uint8Array, existing?: string): Promise<{ file: string; version: string } | undefined> {
  const base = await connector('box');
  if (!base) return undefined;
  const ext = clip[4] === 0x66 && clip[5] === 0x74 ? 'mp4' : 'webm';
  const name = `${clean(title)}.${ext}`;
  const top = await folder(base, 'Red Pen', '0');
  const parent = await folder(base, clean(project), await folder(base, clean(student), top));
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
