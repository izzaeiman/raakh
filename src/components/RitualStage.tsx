"use client";

import gsap from "gsap";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { drawLetter } from "@/lib/drawLetter";
import { goTo } from "@/lib/go";
import { isBlank } from "@/lib/letter";
import { drawer } from "@/lib/storage";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { progress, world } from "@/lib/world";
import { useRaakh, type Ritual } from "@/state/raakh";
import { BurningLetterAnimation } from "@/components/BurningLetterAnimation";
import { FloatingLetterAnimation } from "@/components/FloatingLetterAnimation";
import { KeepingAnimation } from "@/components/KeepingAnimation";
import { DownloadLetter } from "@/components/LetterPreview";
import { PaperAirplaneAnimation } from "@/components/PaperAirplaneAnimation";
import { RITUALS } from "@/components/ReleaseRitualSelector";

const PLAYS = { burn: BurningLetterAnimation, fly: PaperAirplaneAnimation, water: FloatingLetterAnimation, keep: KeepingAnimation } as const;
const SAID: Record<Ritual, string> = { burn: "Your letter is burning.", fly: "Your letter is flying toward the sun.", water: "Your letter is drifting away.", keep: "Your letter is being put away." };

/** Asks once, clearly, then lets the chosen ritual happen and hands over to the sunset. */
export function RitualStage({ ritual }: { ritual: Ritual }) {
  const { letter, clear, keepingDraft, setRitual, still, enter } = useRaakh();
  const box = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState<HTMLCanvasElement | null>(null);
  const [going, setGoing] = useState(false);
  const [full, setFull] = useState(false);
  const info = RITUALS.find((r) => r.id === ritual)!;
  const blank = isBlank(letter);
  const keep = ritual === "keep";

  useFocusTrap(box, going ? undefined : () => setRitual(null));

  useEffect(() => {
    let live = true;
    void drawLetter(letter, { scale: 1.7, ratio: 1.36 }).then((c) => { if (live) setPage(c); });
    return () => { live = false; };
  }, [letter]);

  const finish = useCallback(() => {
    clear();
    setRitual(null);
    requestAnimationFrame(() => goTo("closing", true));
    gsap.to(world, { heldAt: 1, duration: 3.5, ease: "sine.inOut" });
    gsap.to(world, { hold: 0, duration: 2.5, delay: 3.6, ease: "sine.inOut" });
  }, [clear, setRitual]);

  const begin = () => {
    if (keep && !drawer.add(letter)) { setFull(true); return; }
    setGoing(true);
    gsap.killTweensOf(world, "hold,heldAt");
    world.heldAt = progress();
    world.hold = 1;
    gsap.to(world, { heldAt: keep ? 0.8 : 0.9, duration: still ? 2 : 11, ease: "sine.inOut" });
  };

  // Calm mode: the page simply fades.
  const shown = going && still;
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(finish, 3200);
    return () => clearTimeout(timer);
  }, [shown, finish]);

  const Play = PLAYS[ritual];
  return (
    <div ref={box} className="ritual" data-going={going} role="dialog" aria-modal="true" aria-label={info.name}>
      {going && <p role="status" className="sr-only">{SAID[ritual]}</p>}
      {going && page && (still
        ? <motion.img className="ritual-still" src={page.toDataURL("image/jpeg", 0.85)} alt="" initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 2.8, delay: 0.3 }} />
        : <Play page={page} onDone={finish} />)}
      <AnimatePresence>
        {!going && (
          <motion.div className="confirm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}>
            <div className="confirm-page">{page && <img src={page.toDataURL("image/jpeg", 0.85)} alt={blank ? "A blank page" : "Your finished letter"} />}</div>
            <div className="confirm-words">
              <h2 className="line">{info.name}</h2>
              {blank && <p>The page is blank. {keep ? "There is nothing to keep yet." : "You can let a blank page go too, if that is what today needs."}</p>}
              {!blank && !keep && <p>Once it is gone, no one can bring it back, not even you.{keepingDraft && " The draft kept in this browser will be erased with it."}</p>}
              {!blank && keep && <p>It will be kept in this browser, on this device only. Clearing your browsing data erases it, and anyone who uses this browser could open it. For a copy that lasts, download it.</p>}
              {full && <p role="alert">This browser would not store it. Private windows often don&rsquo;t allow it. Please download a copy instead.</p>}
              <div className="confirm-actions">
                {!(blank && keep) && <button type="button" className="gold-button" onClick={begin} disabled={!page}>{info.yes}</button>}
                <button type="button" className="quiet-button" onClick={() => setRitual(null)} data-autofocus>Not yet</button>
              </div>
              {!blank && <div className="confirm-copies"><DownloadLetter letter={letter} /></div>}
              {keep && <button type="button" className="text-button" onClick={() => { setRitual(null); enter("drawer"); }}>Open the drawer</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
