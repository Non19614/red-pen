// Everything drawn by hand on the page. Our own strokes, made by a small wobble so no two lines are the same.
const wobble = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - .5; }; };

/** A pencil line across the page. */
export function Rule({ seed = 1 }: { seed?: number }) {
  const w = wobble(seed);
  const points = Array.from({ length: 9 }, (_, i) => `${i * 125},${(4 + w() * 3).toFixed(1)}`);
  return <svg class="rule" viewBox="0 0 1000 8" preserveAspectRatio="none" aria-hidden="true"><polyline points={points.join(' ')} /></svg>;
}
/** A red pen stroke under some words. */
export function Underline({ children, seed = 3, long = false }: { children: preact.ComponentChildren; seed?: number; long?: boolean }) {
  const w = wobble(seed);
  const y = () => (7 + w() * 5).toFixed(1);
  return (
    <span class={`underlined ${long ? 'long' : ''}`}>{children}
      <svg viewBox="0 0 400 16" preserveAspectRatio="none" aria-hidden="true"><path d={`M1 ${y()} C 60 ${y()}, 90 ${y()}, 140 ${y()} S 230 ${y()}, 262 ${y()} S 350 ${y()}, 399 ${y()}`} /></svg>
    </span>
  );
}
const SHAPES = {
  broken: ['M7 8 C 13 14, 21 22, 29 30', 'M29 7 C 22 14, 14 23, 6 29'],
  fixed: ['M6 19 C 9 22, 12 26, 14 30 C 18 20, 24 11, 32 6'],
  unsure: ['M11 12 C 12 4, 26 5, 24 14 C 23 19, 18 19, 18 24', 'M18 30 L 18.4 30.6'],
};
/** A teacher's cross, tick or question mark. */
export function Mark({ kind, seed = 1 }: { kind: keyof typeof SHAPES; seed?: number }) {
  const turn = (wobble(seed)() * 16).toFixed(1);
  return <svg class={`pen-mark ${kind}`} viewBox="0 0 36 36" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>{SHAPES[kind].map((d) => <path key={d} d={d} />)}</svg>;
}
export const Curl = ({ up = false }: { up?: boolean }) => <svg class={`curl ${up ? 'up' : ''}`} viewBox="0 0 24 34" aria-hidden="true"><path d="M20 3 C 6 4, 3 14, 9 29" /><path d="M3 23 L 9.5 30 L 14 22" /></svg>;
export const Nib = () => <svg class="nib" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 23 L 8 15 L 20 3 L 25 8 L 13 20 Z" fill="currentColor" /><path d="M17 6 L 22 11" stroke="var(--card)" stroke-width="1.6" /></svg>;
export const Play = () => <svg viewBox="0 0 12 14" width="11" height="13" aria-hidden="true"><path d="M1 1 L 11 7 L 1 13 Z" fill="currentColor" /></svg>;
