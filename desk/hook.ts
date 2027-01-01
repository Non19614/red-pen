// GitHub knocks when a student pushes, and that knock wakes the desk. Only GitHub knows the secret, so nobody else can make it work.
import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Submission } from './types.js';

const SECRET = process.env.HOOK_SECRET ?? '';
export const hooksOn = (): boolean => SECRET.length >= 20;
/** With no secret set, or a short one, no knock is believed. */
export function fromGitHub(body: Uint8Array, signature: string, secret = SECRET): boolean {
  if (secret.length < 20 || !/^sha256=[0-9a-f]{64}$/.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(body).digest(), Buffer.from(signature.slice(7), 'hex'));
}
/** The desk's own schedule asks for a round. It runs on this Sprite, and reads the secret from a file here. */
export const fromSchedule = (given: string, secret = SECRET): boolean => secret.length >= 20 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
/** Which student's work is this push about? It says only where to look: the version itself is read from GitHub. */
export function pushed(body: unknown, work: Submission[]): Submission[] {
  const b = body as { repository?: { full_name?: unknown; default_branch?: unknown }; ref?: unknown; deleted?: unknown };
  const repo = String(b.repository?.full_name ?? '').toLowerCase();
  const branch = String(b.ref ?? '').replace(/^refs\/heads\//, '');
  if (!repo || b.deleted === true || !String(b.ref ?? '').startsWith('refs/heads/')) return [];
  return work.filter((s) => !s.box && !s.guest && s.repo.toLowerCase() === repo && (s.ref ? s.ref === branch : branch === String(b.repository?.default_branch ?? branch)));
}
