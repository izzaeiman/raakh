/** Anything on fire can offer points for embers to rise from. */
type Source = () => { x: number; y: number } | null;
const sources = new Set<Source>();
export const addSource = (s: Source) => { sources.add(s); return () => { sources.delete(s); }; };
export function pickSource(): { x: number; y: number } | null {
  const all = [...sources];
  return all.length ? all[Math.floor(Math.random() * all.length)]() : null;
}
