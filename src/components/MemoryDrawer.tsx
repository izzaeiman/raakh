"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { directionOf, paperOf, salutationOf, type SavedLetter } from "@/lib/letter";
import { drawer } from "@/lib/storage";
import { LetterPreview } from "@/components/LetterPreview";
import { Sheet } from "@/components/Sheet";

/** Letters kept in this browser. Opening, copying and deleting are all here, in plain words. */
export function MemoryDrawer() {
  const [letters, setLetters] = useState<SavedLetter[]>([]);
  const [open, setOpen] = useState<SavedLetter | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => setLetters(drawer.all()), []);
  return (
    <div className="drawer">
      <p className="note">Letters here live in this browser, on this device only. Raakh cannot see them or recover them. Clearing your browsing data erases them, and anyone who uses this browser could open them, so download anything you want to be sure of.</p>
      {letters.length === 0 && <p className="line drawer-empty">The drawer is empty. When you finish a letter, choose &ldquo;Keep it somewhere&rdquo; to put it here.</p>}
      <ul>
        {letters.map((l) => (
          <li key={l.id}>
            <Sheet paper={paperOf(l.paper).id} className="kept">
              <button type="button" className="kept-open" onClick={() => setOpen(l)}>
                <strong>{salutationOf(l.recipient)}</strong>
                <span dir={directionOf(l.body)}>{l.body.slice(0, 110)}{l.body.length > 110 && "…"}</span>
                <time dateTime={new Date(l.keptAt).toISOString()}>{new Date(l.keptAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}</time>
              </button>
            </Sheet>
            {asking === l.id ? (
              <p className="ask">Delete this letter for good?
                <button type="button" className="quiet-button" onClick={() => { setLetters(drawer.remove(l.id)); setAsking(null); }}>Yes, delete it</button>
                <button type="button" className="quiet-button" onClick={() => setAsking(null)}>No</button>
              </p>
            ) : (
              <p className="ask"><button type="button" className="text-button" onClick={() => setOpen(l)}>Open</button><button type="button" className="text-button" onClick={() => setAsking(l.id)}>Delete</button></p>
            )}
          </li>
        ))}
      </ul>
      <AnimatePresence>{open && <LetterPreview letter={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  );
}
