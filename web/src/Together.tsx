// Before and after: the first and the newest version, side by side, filmed at the same moment on two identical computers.
import { useEffect, useRef, useState } from 'preact/hooks';
import type { Finding, Submission } from '../../desk/types.js';
import { together } from './api.js';
import { Mark, Play } from './Pen.js';
import { Spinner } from './Progress.js';

export function Together({ s, f, refresh }: { s: Submission; f: Finding; refresh: () => void }) {
  const [said, say] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const t = f.together;
  const busy = t?.state === 'waiting' || t?.state === 'running';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ready = !busy && t?.before && t.after ? { before: t.before, after: t.after } : undefined;
  const start = () => { say(''); together(s.id, f.id).then(refresh, (e: Error) => say(e.message)); box.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); };
  // The class page can lead straight here.
  useEffect(() => { if (location.hash.endsWith('/together')) setTimeout(() => box.current?.scrollIntoView({ block: 'center' }), 60); }, [f.id, location.hash]);
  const watchBoth = () => box.current?.querySelectorAll('video').forEach((v) => { v.currentTime = 0; void v.play(); });
  const loaded = useRef(new Set<string>());
  useEffect(() => { loaded.current.clear(); }, [t?.at]);
  // Start them together, not when each is ready.
  const canPlay = (which: string) => { if (loaded.current.has(which)) return; loaded.current.add(which); if (loaded.current.size === 2 && !calm) watchBoth(); };

  const side = (which: 'before' | 'after', label: string, kind: Finding['status'], where: string) => (
    <figure>
      <div class="photo">{ready
        ? <video key={`${t!.at}${which}`} src={`/clips/${s.id}/${ready[which]}?at=${t!.at}`} muted playsInline preload="auto" onCanPlayThrough={() => canPlay(which)} onClick={watchBoth} aria-label={`${label}: ${f.title}`} />
        : <div class="blank">{busy ? <Spinner /> : <Mark kind={kind} />}</div>}</div>
      <figcaption><b>{label}</b><Mark kind={kind} /><span>{where}</span></figcaption>
    </figure>
  );
  return (
    <div class="together" ref={box}>
      <div class="together-words">
        <h3>Before and after, at the same time</h3>
        <p>Red Pen has a second lab, an exact copy of the first. The first version runs on one and the newest on the other, with the same clicks. Only the student’s change is different.</p>
        <div class="acts">
          <button class="key red" disabled={busy || s.state !== 'done'} onClick={start}><span class="cap">{busy ? <Spinner /> : <Play />}</span>{busy ? (t?.state === 'waiting' ? 'Waiting for the lab' : t?.now ?? 'Starting') : ready ? 'Run both again now' : 'Run both now'}</button>
          {ready && <button class="key glass" onClick={watchBoth}>Play both again</button>}
        </div>
        <p role="status" class="small">{said || (busy ? 'This takes one to two minutes.' : t?.state === 'failed' ? t.why : ready && t?.seconds ? `Run ${new Date(t.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}. The second lab was ready in ${t.seconds} seconds, and nothing of this run is left on it.` : '')}</p>
      </div>
      <div class="pair">{side('before', 'First version', 'broken', 'on the lab')}{side('after', 'Newest version', f.status, 'on its copy')}</div>
    </div>
  );
}
