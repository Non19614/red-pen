import { useEffect, useState } from 'preact/hooks';

const read = () => location.hash.slice(1).split('/').filter(Boolean);
export const go = (to: string) => { if (to) location.hash = to; else { history.pushState(null, '', location.pathname); dispatchEvent(new HashChangeEvent('hashchange')); } };
export function useRoute(): string[] {
  const [at, set] = useState(read);
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); addEventListener('popstate', f); return () => { removeEventListener('hashchange', f); removeEventListener('popstate', f); }; }, []);
  return at;
}
