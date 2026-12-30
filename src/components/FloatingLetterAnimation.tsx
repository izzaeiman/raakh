"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { world } from "@/lib/world";
import type { RitualProps } from "@/components/BurningLetterAnimation";

/** The page is laid on the water inside the sky itself, so it is lit by the same sunset. */
export function FloatingLetterAnimation({ page, onDone }: RitualProps) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    world.letterImage = page;
    const l = world.letter;
    Object.assign(l, { on: 1, z: 0.98, x: -0.03, turn: 0.1, fade: 0, aspect: page.width / page.height, lift: 0 });
    const line = gsap.timeline({ onComplete: () => done.current() })
      .to(l, { lift: 1, duration: 2.6, ease: "sine.inOut" }, 0)
      .to(l, { fade: 1, duration: 1.8, ease: "sine.inOut" }, 1.2)
      .to(l, { z: 1.12, turn: -0.06, duration: 4.4, ease: "sine.inOut" }, 1.4)
      .to(l, { z: 9, duration: 10, ease: "power2.in" }, 5.2)
      .to(l, { turn: 0.55, duration: 10, ease: "sine.inOut" }, 5.4)
      .to(l, { x: 0.12, duration: 9, ease: "sine.inOut" }, 5.4)
      .to(l, { lift: 0, duration: 7, ease: "sine.inOut" }, 7.6)
      .to(l, { fade: 0, duration: 1.8, ease: "sine.in" }, 13.4);
    return () => { line.kill(); Object.assign(l, { on: 0, fade: 0, lift: 0 }); world.letterImage = null; };
  }, [page]);
  return null;
}
