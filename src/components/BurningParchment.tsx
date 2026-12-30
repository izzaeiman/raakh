"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { file } from "@/lib/base";
import { loadImage } from "@/lib/gl";
import { project, through, widthOf } from "@/lib/plane";
import { SheetFire } from "@/lib/sheetFire";
import { addSource } from "@/lib/sparks";
import { useRaakh } from "@/state/raakh";
import { Lying, usePhotograph } from "@/components/Photograph";

export type Burning = { /** 0 resting, 1 consumed */ gone: number };
const RATIO = 1.3;

/** The old letter on the table. One corner has caught, and it is in no hurry. */
export function BurningParchment({ state, children }: { state: RefObject<Burning>; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const hung = usePhotograph();
  const now = useRef(hung);
  now.current = hung;
  const { still } = useRaakh();
  const framing = hung?.framing;
  const width = hung ? widthOf(hung.quad(hung.f.paper)) : 0;
  const fire = useRef<SheetFire | null>(null);

  useEffect(() => { if (width) fire.current?.resize(width, width * RATIO); }, [width]);

  useEffect(() => {
    if (!framing) return;
    const el = box.current!;
    const paper = file(`/textures/photo-paper-${framing}.webp`);
    const sheet = (fire.current = SheetFire.create(canvas.current!));
    if (!sheet) { el.style.background = `url("${paper}") center/100% 100%`; return; }
    let raf = 0, last = 0, start = 0, visible = true, ready = false, live = true, drawn = -1;
    const w = widthOf(now.current!.quad(now.current!.f.paper));
    sheet.resize(w, w * RATIO);
    loadImage(paper).then((image) => { if (live) { sheet.paper(image); ready = true; } }, () => {});
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { rootMargin: "10%" });
    seen.observe(el);

    const frame = (at: number) => {
      raf = requestAnimationFrame(frame);
      if (!ready || !visible || document.hidden || at - last < 32) return;
      last = at;
      start ||= at;
      const gone = state.current?.gone ?? 0;
      if (still && drawn === gone) return;
      if (gone >= 1 && drawn >= 1) return;
      drawn = gone;
      const t = (at - start) / 1000;
      // It keeps creeping, a little, for as long as someone sits with it.
      const creep = still ? 0.03 : 0.05 * (1 - Math.exp(-t / 90));
      sheet.draw({
        time: still ? 20 : t + 20, burn: 0.13 + creep + gone * 1.5, lit: 0,
        flame: gone >= 1 ? 0 : still ? 0.5 : Math.min(1, 0.55 + gone * 1.2), light: 0, fade: gone >= 1 ? 0 : still ? 1 : Math.min(1, t / 1.4),
      });
    };
    raf = requestAnimationFrame(frame);
    const remove = addSource(() => {
      const h = now.current, s = visible && (state.current?.gone ?? 0) < 1 ? sheet.spark() : null;
      if (!s || !h) return null;
      const quad = h.quad(h.f.paper), wide = widthOf(quad);
      const [x, y] = through(project(wide, wide * RATIO, quad), s.x * wide, s.y * wide * RATIO);
      const r = el.closest(".landing-stage")!.getBoundingClientRect();
      return { x: r.left + x, y: r.top + y };
    });
    return () => { live = false; cancelAnimationFrame(raf); seen.disconnect(); remove(); sheet.dispose(); fire.current = null; };
  }, [framing, still, state]);

  return (
    <Lying on={(f) => f.paper} ratio={RATIO} className="letter">
      <div ref={box} className="letter-paper">
        <canvas key={framing} ref={canvas} aria-hidden="true" />
      </div>
      <div className="parchment-words">{children}</div>
    </Lying>
  );
}
