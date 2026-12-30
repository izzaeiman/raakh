"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { SheetFire } from "@/lib/sheetFire";
import { addSource } from "@/lib/sparks";
import { world } from "@/lib/world";

export type RitualProps = { page: HTMLCanvasElement; onDone: () => void };

/** The visitor's own page, handwriting and all, taken by the fire from one corner. */
export function BurningLetterAnimation({ page, onDone }: RitualProps) {
  const sheet = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    const el = sheet.current!;
    const fire = SheetFire.create(canvas.current!);
    if (!fire) {
      el.style.background = `url(${page.toDataURL("image/jpeg", 0.85)}) center/100% 100%`;
      const fade = gsap.to(el, { autoAlpha: 0, duration: 5, ease: "power1.in", onComplete: () => done.current() });
      return () => { fade.kill(); };
    }
    fire.paper(page);
    const size = () => fire.resize(el.offsetWidth, el.offsetHeight);
    size();
    window.addEventListener("resize", size);
    const s = { burn: -0.12, flame: 0, y: 0, time: 20 };
    const draw = () => {
      s.time += gsap.ticker.deltaRatio(60) / 60;
      fire.draw({ time: s.time, burn: s.burn, lit: 1, flame: s.flame, light: 1, fade: 1 });
    };
    gsap.ticker.add(draw);
    const remove = addSource(() => {
      const p = fire.spark();
      if (!p) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + p.x * r.width, y: r.top + p.y * r.height };
    });
    const line = gsap.timeline({ onComplete: () => done.current() })
      .to(s, { flame: 1, duration: 1.4, ease: "sine.in" }, 0.6)
      .to(world, { fire: 1, duration: 1.6 }, 0.8)
      .to(s, { burn: 1.5, duration: 12, ease: "sine.inOut" }, 0.6)
      .to(el, { y: -18, duration: 12, ease: "none" }, 0)
      .to(s, { flame: 0, duration: 1.2 }, 11.2)
      .to(world, { fire: 0, duration: 2 }, 11);
    return () => { line.kill(); gsap.ticker.remove(draw); remove(); window.removeEventListener("resize", size); fire.dispose(); world.fire = 0; };
  }, [page]);

  return <div ref={sheet} className="ritual-sheet" style={{ aspectRatio: `${page.width} / ${page.height}` }}><canvas ref={canvas} aria-hidden="true" /></div>;
}
