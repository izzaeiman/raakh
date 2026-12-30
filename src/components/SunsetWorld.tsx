"use client";

import { useEffect, useRef } from "react";
import { Shader } from "@/lib/gl";
import { SKY_FRAGMENT } from "@/lib/sky";
import { progress, skyAt, world } from "@/lib/world";
import { useRaakh } from "@/state/raakh";

const css = (c: readonly number[]) => `rgb(${c.map((v) => Math.round(v * 255)).join(" ")})`;

/** The sky and water behind everything. Drawn at a low resolution, since clouds are soft. */
export function SunsetWorld() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { still } = useRaakh();

  useEffect(() => {
    const canvas = ref.current!;
    const root = document.documentElement;
    let shader = Shader.create(canvas, SKY_FRAGMENT);
    let raf = 0, last = 0, time = 40, drawn = "", uploaded: unknown = null, near = false;
    let before = 0, slow = 0, counted = 0;

    const size = () => {
      world.sunX = window.innerWidth < 760 ? 0.6 : 0.66;
      near = world.letter.on > 0;
      const want = near ? Math.min(window.devicePixelRatio || 1, 1.5) * Math.max(world.quality, 0.7) : (window.innerWidth < 760 ? 0.75 : 0.55) * world.quality;
      canvas.width = Math.max(2, Math.round(window.innerWidth * want));
      canvas.height = Math.max(2, Math.round(window.innerHeight * want));
      drawn = "";
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // If frames keep arriving late, draw fewer pixels rather than stutter.
      const gap = now - before;
      before = now;
      if (gap < 400) { slow += gap; counted++; }
      if (counted === 60) {
        if (slow / counted > 34 && world.quality > 0.45) { world.quality *= 0.75; size(); }
        slow = counted = 0;
      }
      const wait = world.letter.on ? 15 : 32;
      if (now - last < wait || document.hidden) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const p = progress();
      root.dataset.light = String(p > 0.88);
      if (world.covered && !world.letter.on && !world.hold) return;
      const s = skyAt(p);
      if (!shader) {
        // Without WebGL the same colours are drawn as one plain sky.
        const key = p.toFixed(3);
        if (key !== drawn) { drawn = key; canvas.style.background = `linear-gradient(${css(s.top)}, ${css(s.mid)} 55%, ${css(s.low)})`; }
        return;
      }
      if (still) {
        const key = `${p.toFixed(3)} ${world.breath.toFixed(3)} ${world.letter.on} ${world.letter.fade.toFixed(2)}`;
        if (key === drawn) return;
        drawn = key;
      } else time += dt;
      if (world.letter.on > 0 !== near) size();
      if (world.letterImage && world.letterImage !== uploaded) { shader.image("uLetterImage", 1, world.letterImage); uploaded = world.letterImage; }
      const l = world.letter;
      shader.set({
        uSize: [canvas.width, canvas.height], uTime: time, uTop: s.top, uMid: s.mid, uLow: s.low,
        uHorizon: Math.max(s.horizon, 0) * (1 - l.lift) + 0.64 * l.lift, uSun: s.sun, uSunY: s.sunY, uClouds: s.clouds, uGlow: s.glow, uBreath: world.breath, uSunX: (world.sunX - 0.5) * (canvas.width / canvas.height),
        uLetterOn: l.on, uLetter: [l.x, l.z, l.turn, l.aspect], uLetterFade: l.fade,
      });
      shader.draw();
    };
    const lost = (e: Event) => { e.preventDefault(); shader = null; };
    const restored = () => { shader = Shader.create(canvas, SKY_FRAGMENT); uploaded = null; drawn = ""; };
    size();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", size);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      shader?.dispose();
    };
  }, [still]);

  return <canvas ref={ref} className="world" aria-hidden="true" />;
}
