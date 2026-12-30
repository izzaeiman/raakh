"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef, type ReactNode } from "react";
import { world } from "@/lib/world";
import { useRaakh } from "@/state/raakh";

/**
 * Turns scrolling into time of day. Each scene names the stretch of sky it
 * covers with data-sky="from,to"; one ScrollTrigger reads them all.
 */
export function SunsetScrollExperience({ children }: { children: ReactNode }) {
  const root = useRef<HTMLElement>(null);
  const { room, ritual, still } = useRaakh();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    type Stop = { y: number; p: number };
    let stops: Stop[] = [];
    let desk = { top: 0, bottom: 0 };
    const measure = () => {
      stops = [];
      const half = window.innerHeight / 2;
      root.current?.querySelectorAll<HTMLElement>("[data-sky]").forEach((el) => {
        const [from, to] = el.dataset.sky!.split(",").map(Number);
        const top = el.getBoundingClientRect().top + window.scrollY - half;
        stops.push({ y: top, p: from }, { y: top + el.offsetHeight, p: to });
      });
      const d = document.getElementById("write");
      if (d) { const r = d.getBoundingClientRect(); desk = { top: r.top + window.scrollY, bottom: r.bottom + window.scrollY }; }
    };
    const read = () => {
      const y = window.scrollY;
      let i = 0;
      while (i < stops.length - 2 && y > stops[i + 1].y) i++;
      const a = stops[i], b = stops[i + 1];
      if (!a || !b) return;
      world.scroll = a.p + (b.p - a.p) * Math.min(1, Math.max(0, (y - a.y) / Math.max(1, b.y - a.y)));
      // The desk fades at its edges, so the sky is only fully hidden well inside it.
      const h = window.innerHeight;
      world.covered = y < h * 0.7 || (y > desk.top + h * 0.3 && y + h < desk.bottom - h * 0.3);
    };
    const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: read, onRefresh: () => { measure(); read(); } });
    const grow = new ResizeObserver(() => { measure(); read(); ScrollTrigger.update(); });
    grow.observe(root.current!);
    measure();
    read();

    // Lines settle into place as they are reached.
    const lines = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>("[data-rise]").forEach((el) => {
        if (still) return;
        gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.8, ease: "sine.out", scrollTrigger: { trigger: el, start: "top 84%", once: true } });
      });
    }, root);
    return () => { trigger.kill(); grow.disconnect(); lines.revert(); };
  }, [still]);

  const hidden = room !== null;
  return (
    <main ref={root} inert={hidden || ritual !== null} className="journey" data-hidden={hidden} data-ritual={ritual !== null}>
      {children}
    </main>
  );
}
