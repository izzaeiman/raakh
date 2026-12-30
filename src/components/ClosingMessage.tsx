"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import { world } from "@/lib/world";
import { useRaakh } from "@/state/raakh";

/** The sky finishing its change, with nothing asked of anyone. */
export function SunsetTransition() {
  return <div className="sunset" data-sky="0.74,0.99" aria-hidden="true" />;
}

/** The last words, one at a time. At the end the sun itself breathes in and out. */
export function ClosingMessage() {
  const root = useRef<HTMLElement>(null);
  const { still, room, ritual } = useRaakh();
  const quiet = room !== null || ritual !== null;

  useEffect(() => {
    if (still || quiet) return;
    const el = root.current!;
    const context = gsap.context(() => {
      const line = gsap.timeline({ paused: true, defaults: { ease: "sine.inOut" } });
      const show = (s: string, at: string | number, d = 2.2) => line.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: d }, at);
      gsap.set([".c1", ".c2", ".c3", ".c4", ".c5"], { autoAlpha: 0 });
      show(".c1", 1.2);
      show(".c2", 5.6);
      line.to([".c1", ".c2"], { autoAlpha: 0, duration: 1.8 }, 11);
      show(".c3", 13);
      line.to(".c3", { autoAlpha: 0, duration: 1.8 }, 19.5);
      show(".c4", 21.6, 3);
      show(".c5", 26.5, 3);
      const breathe = gsap.timeline({ paused: true, repeat: -1 }).to(world, { breath: 1, duration: 4.5, ease: "sine.inOut" }).to(world, { breath: 0, duration: 6.5, ease: "sine.inOut" });
      const seen = new IntersectionObserver(([e]) => {
        if (e.intersectionRatio > 0.55) { line.play(); breathe.play(); }
        else if (!e.isIntersecting) { breathe.pause(); gsap.to(world, { breath: 0, duration: 1 }); }
      }, { threshold: [0, 0.56] });
      seen.observe(el);
      return () => { seen.disconnect(); world.breath = 0; };
    }, root);
    return () => context.revert();
  }, [still, quiet]);

  return (
    <section ref={root} id="closing" tabIndex={-1} data-sky="0.99,1" className="closing" aria-label="A last word">
      <div>
        <p className="c1 line">Perhaps the goodbye was never for them.</p>
        <p className="c2 line">Perhaps it was for you.</p>
      </div>
      <div><p className="c3 line">Whatever you leave here, may you carry a little less tomorrow.</p></div>
      <div>
        <p className="c4 line breathe">And now, breathe.</p>
        <p className="c5 quiet">Not everything you lose is a loss.</p>
      </div>
    </section>
  );
}
