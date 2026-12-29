// Where a student's work comes from: GitHub, or a zip they put in their Box folder. Every version from Box is kept, so an old one can be opened again.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import * as github from './github.js';
import { DATA } from './store.js';
import type { Submission } from './types.js';

export const zipFile = (id: string, sha: string) => path.join(DATA, id, `${sha}.zip`);
export const latest = async (s: Submission): Promise<string> => (s.box ? s.box.sha : github.latest(s));
export async function download(s: Submission, sha: string): Promise<Uint8Array> {
  if (!/^[0-9a-f]{40}$/i.test(sha)) throw new Error('That is not a version of this project');
  return s.box ? new Uint8Array(readFileSync(zipFile(s.id, sha))) : github.download(s.repo, sha);
}
