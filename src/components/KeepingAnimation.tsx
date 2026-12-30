"use client";

import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import { file } from "@/lib/base";
import type { RitualProps } from "@/components/BurningLetterAnimation";

/** Folded in thirds, laid in the drawer, and the drawer pushed closed. */
export function KeepingAnimation({ page, onDone }: RitualProps) {
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const src = useMemo(() => `url(${page.toDataURL("image/jpeg", 0.88)})`, [page]);
  useEffect(() => {
    const context = gsap.context(() => {
      gsap.timeline({ onComplete: () => done.current(), defaults: { ease: "power2.inOut" } })
        .from(".fold", { autoAlpha: 0, duration: 0.8 }, 0)
        .to(".fold-bottom", { rotateX: 178, duration: 1.5 }, 0.9)
        .to(".fold-top", { rotateX: -176, duration: 1.5 }, 2.1)
        .fromTo(".drawer-box", { yPercent: 130 }, { yPercent: 0, duration: 1.8, ease: "power3.out" }, 2.9)
        .to(".fold", { scale: 0.5, y: () => window.innerHeight * 0.1, rotate: -5, duration: 1.6 }, 3.9)
        .fromTo(".drawer-edge", { yPercent: -110 }, { yPercent: 0, duration: 1.4, ease: "power3.out" }, 4.6)
        .to([".drawer-box", ".fold"], { y: () => `-=${window.innerHeight * 0.92}`, duration: 2.1, ease: "power2.in" }, 6.4)
        .to(".drawer-edge", { yPercent: -110, duration: 1.6, ease: "power2.in" }, 8.5);
    }, root);
    return () => context.revert();
  }, [page]);
  return (
    <div ref={root} className="keeping" aria-hidden="true">
      <div className="drawer-box"><img src={file("/textures/drawer.webp")} alt="" /></div>
      <div className="fold" style={{ "--page": src, aspectRatio: `${page.width} / ${page.height}` } as React.CSSProperties}>
        <div className="fold-middle" /><div className="fold-bottom"><i /><b /></div><div className="fold-top"><i /><b /></div>
      </div>
      <div className="drawer-edge" style={{ backgroundImage: `url("${file("/textures/wood.webp")}")` }} />
    </div>
  );
}
