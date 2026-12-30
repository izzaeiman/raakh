"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useEffect, useRef } from "react";
import { BurningParchment, type Burning } from "@/components/BurningParchment";
import { OpeningSoundtrack } from "@/components/OpeningSoundtrack";
import { Photograph } from "@/components/Photograph";
import { goTo } from "@/lib/go";
import { useRaakh } from "@/state/raakh";

/** A letter found on a table at night. The first thing scrolling does is let it burn. */
export function LandingScene() {
  const section = useRef<HTMLElement>(null);
  const burning = useRef<Burning>({ gone: 0 });
  const { still } = useRaakh();

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const context = gsap.context(() => {
      gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: section.current, start: "top top", end: "bottom bottom", scrub: still ? true : 1 } })
        .to(burning.current, { gone: 1, duration: 0.6, ease: "power1.in" }, 0.02)
        .to(".parchment-words", { autoAlpha: 0, duration: 0.24 }, 0.04)
        .to([".title", ".opening-song"], { autoAlpha: 0, duration: 0.2 }, 0.16)
        .to(".photo-shadow", { opacity: 0, duration: 0.24 }, 0.14)
        .to(".photograph", { autoAlpha: 0, duration: 0.26 }, 0.5)
        .fromTo(".weight", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.16 }, 0.62)
        .to(".weight", { autoAlpha: 0, duration: 0.1 }, 0.9);
    }, section);
    return () => context.revert();
  }, [still]);

  return (
    <section ref={section} className="landing" data-sky="0,0.2" aria-label="Raakh">
      <span className="parchment-mark" aria-hidden="true" />
      <div className="landing-stage">
        <Photograph>
          <h1 className="title">
            <span lang="ur" dir="rtl" className="urdu">راکھ</span>
            <span className="title-roman">Raakh</span>
            <span className="title-line">The art of letting go</span>
          </h1>
          <BurningParchment state={burning}>
            <p className="headline">Some things are too heavy to carry forever.</p>
            <p className="support">A little space for everything you never got to say.</p>
            <button type="button" className="ink-link" onClick={() => goTo("acknowledge")}>
              Begin letting go
              <svg viewBox="0 0 160 8" preserveAspectRatio="none" aria-hidden="true"><path d="M1 5.2C28 2.6 52 6.4 83 4.1S131 2.2 159 4.6" /></svg>
            </button>
            <p className="aside">Take your time. There&rsquo;s no rush here.</p>
          </BurningParchment>
          <OpeningSoundtrack />
        </Photograph>
        <p className="weight line">Perhaps you&rsquo;ve been holding onto something for too long.</p>
      </div>
    </section>
  );
}
