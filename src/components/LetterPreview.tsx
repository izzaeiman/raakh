"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { download, downloadImage, drawLetter } from "@/lib/drawLetter";
import { asText, type Letter } from "@/lib/letter";
import { useFocusTrap } from "@/lib/useFocusTrap";

export function DownloadLetter({ letter }: { letter: Letter }) {
  const [problem, setProblem] = useState("");
  const picture = () => downloadImage(letter).then(() => setProblem(""), () => setProblem("The picture could not be made here. Try the text copy."));
  return (
    <>
      <button type="button" className="quiet-button" onClick={picture}>Download as a picture</button>
      <button type="button" className="quiet-button" onClick={() => download("raakh-letter.txt", new Blob([asText(letter)], { type: "text/plain;charset=utf-8" }))}>Download as text</button>
      {problem && <p role="alert" className="note">{problem}</p>}
    </>
  );
}

/** The finished page, exactly as it will burn, fly, float or be kept. */
export function LetterPreview({ letter, onClose, children }: { letter: Letter; onClose: () => void; children?: ReactNode }) {
  const [src, setSrc] = useState("");
  const box = useRef<HTMLDivElement>(null);
  useFocusTrap(box, onClose);
  useEffect(() => {
    let live = true;
    void drawLetter(letter, { scale: 1.6 }).then((c) => { if (live) setSrc(c.toDataURL("image/jpeg", 0.9)); });
    return () => { live = false; };
  }, [letter]);
  // Drawn at the end of the page so it sits above everything, whichever scene opened it.
  return createPortal(
    <motion.div ref={box} role="dialog" aria-modal="true" aria-label="Your letter" className="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="preview-scroll">
        {src ? <img src={src} alt={asText(letter)} /> : <p className="note">Unfolding the page</p>}
      </div>
      <div className="preview-actions">
        <button type="button" className="quiet-button" onClick={onClose} data-autofocus>Back</button>
        <DownloadLetter letter={letter} />
        {children}
      </div>
    </motion.div>,
    document.body,
  );
}
