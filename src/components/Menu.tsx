"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { SOUNDS } from "@/lib/ambience";
import { goTo } from "@/lib/go";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useRaakh, type Room } from "@/state/raakh";

const PLACES: { name: string; to: string }[] = [
  { name: "The writing desk", to: "write" },
  { name: "The radio", to: "listen" },
  { name: "Letting go", to: "release" },
];
export const ROOM_NAMES: Record<Room, string> = {
  "quiet-room": "The quiet room", "younger-self": "Letters to my younger self", dictionary: "The unsaid dictionary", drawer: "The memory drawer",
};

function Panel({ close }: { close: () => void }) {
  const { enter, sounds, toggleSound, still, setStill } = useRaakh();
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box, close);
  const go = (to: string) => { close(); enter(null); setTimeout(() => goTo(to), 60); };
  return (
    <motion.div className="menu" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} onClick={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} role="dialog" aria-modal="true" aria-label="Menu" className="menu-sheet">
        <button type="button" className="text-button menu-close" onClick={close}>Close</button>
        <nav aria-label="Raakh">
          <ul>{PLACES.map((p) => <li key={p.to}><button type="button" onClick={() => go(p.to)}>{p.name}</button></li>)}</ul>
          <ul>{(Object.keys(ROOM_NAMES) as Room[]).map((r) => <li key={r}><button type="button" onClick={() => { close(); enter(r); }}>{ROOM_NAMES[r]}</button></li>)}</ul>
        </nav>
        <div className="menu-settings">
          <p id="sounds-label">Sounds around you</p>
          <div role="group" aria-labelledby="sounds-label">
            {SOUNDS.map((s) => <button key={s.id} type="button" className="quiet-button" aria-pressed={sounds[s.id]} onClick={() => toggleSound(s.id)}>{s.label}</button>)}
          </div>
          <button type="button" className="quiet-button" aria-pressed={still} onClick={() => setStill(!still)}>Keep things still</button>
        </div>
      </div>
    </motion.div>
  );
}

/** Two words in the corners, instead of a navigation bar. */
export function Menu() {
  const { enter, room, ritual } = useRaakh();
  const [open, setOpen] = useState(false);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setPast(!e.isIntersecting));
    const mark = document.querySelector(".parchment-mark");
    if (mark) seen.observe(mark);
    return () => seen.disconnect();
  }, []);
  // On narrow screens the words pass right under these, so they step aside
  // while a visitor reads down the page and return when they scroll back up.
  const [aside, setAside] = useState(false);
  useEffect(() => {
    let from = window.scrollY;
    const moved = () => {
      const y = window.scrollY;
      if (Math.abs(y - from) < 8) return;
      setAside(y > from && y > 80);
      from = y;
    };
    window.addEventListener("scroll", moved, { passive: true });
    return () => window.removeEventListener("scroll", moved);
  }, []);
  return (
    <>
      <header className="corners" data-aside={aside && room === null} data-past={past || room !== null} inert={ritual !== null}>
        <a href="#top" onClick={(e) => { e.preventDefault(); enter(null); setTimeout(() => goTo("top"), 60); }}>Raakh</a>
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog">Menu</button>
      </header>
      <AnimatePresence>{open && <Panel close={() => setOpen(false)} />}</AnimatePresence>
    </>
  );
}
