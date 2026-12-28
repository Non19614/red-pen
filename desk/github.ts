// Reads public student projects from GitHub. No sign-in, no key.
const GIT = process.env.GITHUB_URL ?? 'https://github.com';
const FILES = process.env.CODELOAD_URL ?? 'https://codeload.github.com';

export type Link = { repo: string; ref?: string };
/** Reads a project link. It may point at one branch or one version: github.com/name/project/tree/<branch or version>. */
export function readLink(link: string): Link {
  const t = link.trim().replace(/[?#].*$/, '').replace(/\/+$/, '');
  const m = t.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([\w.-]+)\/([\w.-]+)(?:\/(?:tree|commit)\/([\w./-]+))?$/i) ?? t.match(/^([\w.-]+)\/([\w.-]+)$/);
  if (!m) throw new Error('That is not a GitHub project link. It should look like https://github.com/name/project');
  return { repo: `${m[1]}/${m[2].replace(/\.git$/, '')}`, ref: m[3] };
}
/** The version to mark: the one in the link, or the newest. Asks git itself, so it does not use up GitHub's hourly API limit. */
export async function latest({ repo, ref }: Link): Promise<string> {
  if (ref && /^[0-9a-f]{40}$/i.test(ref)) return ref.toLowerCase();
  const r = await fetch(`${GIT}/${repo}.git/info/refs?service=git-upload-pack`, { signal: AbortSignal.timeout(20_000) });
  if (r.status === 401 || r.status === 404) throw new Error(`GitHub has no public project called ${repo}. If it is private, ask the student to make it public.`);
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const refs = await r.text();
  const wanted = ref ? `refs/heads/${ref}` : 'HEAD';
  const line = refs.split(/[\n\0]/).find((l) => l.endsWith(` ${wanted}`));
  if (!line) throw new Error(ref ? `${repo} has no branch called ${ref}. To mark one version, use its full 40-character code.` : `${repo} is empty`);
  return line.slice(-41 - wanted.length, -1 - wanted.length);
}
export async function download(repo: string, sha: string): Promise<Uint8Array> {
  const r = await fetch(`${FILES}/${repo}/tar.gz/${sha}`, { signal: AbortSignal.timeout(60_000) });
  if (!r.ok) throw new Error(`GitHub answered ${r.status}`);
  const tar = new Uint8Array(await r.arrayBuffer());
  if (tar.length > 40_000_000) throw new Error('This project is larger than 40 MB');
  return tar;
}
