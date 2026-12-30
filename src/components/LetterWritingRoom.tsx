"use client";

import { AnimatePresence } from "framer-motion";
import { useState } from "react";
import { file } from "@/lib/base";
import { goTo } from "@/lib/go";
import { isBlank } from "@/lib/letter";
import { useRaakh } from "@/state/raakh";
import { LetterEditor } from "@/components/LetterEditor";
import { LetterPreview } from "@/components/LetterPreview";
import { PaperTextureSelector } from "@/components/PaperTextureSelector";

/** Scene three: the desk. */
export function LetterWritingRoom() {
  const { letter, clear, keepingDraft, keepDraft } = useRaakh();
  const [previewing, setPreviewing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [refused, setRefused] = useState(false);
  const blank = isBlank(letter);

  return (
    <section id="write" tabIndex={-1} data-sky="0.42,0.5" className="desk" aria-labelledby="write-title">
      <div className="desk-view" aria-hidden="true">
        <div className="desk-scene">
          <picture>
            <source media="(max-aspect-ratio: 1/1)" srcSet={file("/textures/desk-tall.webp")} />
            <img src={file("/textures/desk.webp")} alt="" loading="lazy" decoding="async" />
          </picture>
          <span className="candle"><i /></span>
        </div>
      </div>
      <div className="desk-work">
        <h2 id="write-title" className="sr-only">The writing desk</h2>
        <LetterEditor />
        <PaperTextureSelector />
        <div className="desk-actions">
          <button type="button" className="quiet-button" onClick={() => setPreviewing(true)} disabled={blank}>Preview</button>
          <button type="button" className="quiet-button" aria-pressed={keepingDraft} onClick={() => setRefused(!keepDraft(!keepingDraft))}>
            {keepingDraft ? "Stop keeping a draft" : "Keep a draft"}
          </button>
          {clearing ? (
            <span className="ask" role="group" aria-label="Clear the page?">
              Clear the whole page?
              <button type="button" className="quiet-button" onClick={() => { clear(); setClearing(false); }}>Yes, clear it</button>
              <button type="button" className="quiet-button" onClick={() => setClearing(false)}>No</button>
            </span>
          ) : (
            <button type="button" className="quiet-button" onClick={() => setClearing(true)} disabled={blank && !letter.prompt}>Clear</button>
          )}
        </div>
        <p className="note" role="status">
          {refused ? "This browser would not store a draft. Private windows often don't allow it. You can still preview and download your letter."
            : keepingDraft ? "Your draft is kept in this browser, on this device only. Anyone who uses this browser could open it."
            : "Your words stay on this page. Nothing is sent anywhere, and nothing is saved unless you ask."}
        </p>
        <div className="onward">
          <button type="button" className="gold-button" onClick={() => goTo("listen")}>Choose a song for it</button>
          <button type="button" className="text-button" onClick={() => goTo("release")}>or go straight to letting go</button>
        </div>
      </div>
      <AnimatePresence>{previewing && <LetterPreview letter={letter} onClose={() => setPreviewing(false)} />}</AnimatePresence>
    </section>
  );
}
