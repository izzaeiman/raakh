"use client";

import { useRaakh, type Ritual } from "@/state/raakh";

export const RITUALS: { id: Ritual; name: string; line: string; yes: string; art: React.ReactNode }[] = [
  {
    id: "burn", name: "Burn it away", line: "The fire takes it slowly, word by word.", yes: "Yes, burn it",
    art: <><path d="M34 84 28 40l26-6 24 8 2 42Z" /><path d="M40 52h20M39 60h26M40 68h18" opacity=".5" /><path d="M80 86c8-10-2-15 2-25 9 6 13 16 8 25M66 88c4-9-3-13 0-21 7 5 10 13 7 21M50 90c3-6-2-9 0-15 5 4 7 10 5 15" stroke="#d98252" /></>,
  },
  {
    id: "fly", name: "Let it fly", line: "Folded into a paper plane, sent toward the sun.", yes: "Yes, let it fly",
    art: <><path d="M18 62 100 28 66 84 54 66Z" /><path d="M100 28 54 66l-2 20 14-9" /><path d="M8 88c10 2 18-2 24-9" opacity=".5" strokeDasharray="3 5" /></>,
  },
  {
    id: "water", name: "Let the waters take it", line: "Set down on still water, carried to the horizon.", yes: "Yes, let it drift",
    art: <><path d="m38 62 32-9 16 10-33 10Z" /><path d="M14 80c10-5 18 5 28 0s18 5 28 0 18 5 30 0M26 92c8-4 14 4 22 0s14 4 22 0 12 3 16 1" opacity=".7" /><path d="M44 36a16 16 0 0 1 32 0M30 36h60" stroke="#d98252" /></>,
  },
  {
    id: "keep", name: "Keep it somewhere", line: "Put away in a drawer, for when you want it again.", yes: "Keep it in this browser",
    art: <><path d="M16 46h88v38H16Z" /><path d="M24 54h72v22H24Z" opacity=".5" /><circle cx="60" cy="65" r="4.5" /><path d="M36 46V30l46-6v22M44 36l28-4" /></>,
  },
];

/** Scene four: how to let the words go. */
export function ReleaseRitualSelector() {
  const { setRitual } = useRaakh();
  return (
    <section id="release" tabIndex={-1} data-sky="0.62,0.71" className="release" aria-labelledby="release-title">
      <h2 id="release-title" className="line" data-rise>How would you like to let these words go?</h2>
      <ul className="rituals">
        {RITUALS.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => setRitual(r.id)}>
              <svg viewBox="0 0 120 104" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{r.art}</svg>
              <strong>{r.name}</strong>
              <span>{r.line}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
