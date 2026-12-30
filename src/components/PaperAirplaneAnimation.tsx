"use client";

import gsap from "gsap";
import { useEffect, useMemo, useRef } from "react";
import { faces, place, type Folds, type V2, type V3 } from "@/lib/fold";
import { sunOnScreen } from "@/lib/world";
import type { RitualProps } from "@/components/BurningLetterAnimation";

const W = 100;

/** Folds the page into a dart, crease by crease, then sends it into the sun. */
export function PaperAirplaneAnimation({ page, onDone }: RitualProps) {
  const svg = useRef<SVGSVGElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const H = (W * 2 * page.height) / page.width;
  const parts = useMemo(() => faces(W, H), [H]);
  const src = useMemo(() => page.toDataURL("image/jpeg", 0.88), [page]);

  useEffect(() => {
    const root = svg.current!;
    const groups = new Map(parts.map((f) => [f.id, root.querySelector<SVGGElement>(`[data-face="${f.id}"]`)!]));
    const folds: Folds = { corners: 0, edges: 0, spine: 0, wings: 0 };
    const view = { yaw: 0, pitch: 0, roll: 0, x: 0.5, y: 0.5, size: 1, alpha: 0, home: 0 };
    let order = "";

    const draw = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const unit = (Math.min(vh * 0.7, vw * 0.86 * (H / (2 * W))) / H) * view.size;
      const [cy, sy, cp, sp, cr, sr] = [Math.cos(view.yaw), Math.sin(view.yaw), Math.cos(view.pitch), Math.sin(view.pitch), Math.cos(view.roll), Math.sin(view.roll)];
      const look = ([x, y0, z]: V3): V3 => {
        const y = y0 - H * 0.48;
        // roll about the plane's own length, then tip its nose away, then turn
        const x1 = x * cr + z * sr, z1 = -x * sr + z * cr;
        const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
        return [x1 * cy + z2 * sy, y2, -x1 * sy + z2 * cy];
      };
      const sun = sunOnScreen();
      const cx = (view.x + (sun.x - view.x) * view.home) * vw, cyy = (view.y + (sun.y - view.y) * view.home) * vh;
      const toScreen = (p: V3): V2 => { const k = unit * (900 / (900 - p[2])); return [cx + p[0] * k, cyy - p[1] * k]; };
      const depth: [string, number][] = [];
      for (const f of parts) {
        const g = groups.get(f.id)!;
        const c: V2 = [f.flat.reduce((s, p) => s + p[0], 0) / f.flat.length, f.flat.reduce((s, p) => s + p[1], 0) / f.flat.length];
        const at = (x: number, y: number) => look(place(f, [x, y], folds, W, H));
        // place() mirrors the left half, so step away from the spine on both sides
        const o3 = at(c[0], c[1]), x3 = at(c[0] + f.side, c[1]), y3 = at(c[0], c[1] - 1);
        const o = toScreen(o3), px = toScreen(x3), py = toScreen(y3);
        const a = (px[0] - o[0]) * f.side, b = (px[1] - o[1]) * f.side, d1 = py[0] - o[0], d2 = py[1] - o[1];
        const u = c[0] + W, v = H - c[1];
        g.setAttribute("transform", `matrix(${a.toFixed(4)} ${b.toFixed(4)} ${d1.toFixed(4)} ${d2.toFixed(4)} ${(o[0] - a * u - d1 * v).toFixed(2)} ${(o[1] - b * u - d2 * v).toFixed(2)})`);
        const front = a * d2 - b * d1 > 0;
        const e1: V3 = [x3[0] - o3[0], x3[1] - o3[1], x3[2] - o3[2]], e2: V3 = [y3[0] - o3[0], y3[1] - o3[1], y3[2] - o3[2]];
        const n: V3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
        const l = Math.hypot(...n) || 1;
        const light = Math.abs((n[0] * -0.35 + n[1] * -0.62 + n[2] * 0.7) / l);
        (g.children[1] as SVGElement).style.display = front ? "" : "none";
        (g.children[2] as SVGElement).setAttribute("opacity", (0.3 * (1 - Math.min(1, light * 1.25))).toFixed(3));
        depth.push([f.id, o3[2]]);
      }
      const next = depth.sort((p, q) => p[1] - q[1]).map((p) => p[0]);
      if (next.join() !== order) { order = next.join(); next.forEach((id) => root.append(groups.get(id)!)); }
      root.style.opacity = String(view.alpha);
    };

    const line = gsap.timeline({ onUpdate: draw, onComplete: () => done.current(), defaults: { ease: "power2.inOut" } })
      .to(view, { alpha: 1, duration: 0.8, ease: "none" }, 0)
      .to(folds, { corners: 1, duration: 1.5 }, 1.1)
      .to(folds, { edges: 1, duration: 1.5 }, 2.5)
      .to(view, { pitch: -1.02, yaw: 0.5, y: 0.6, size: 0.82, duration: 2.4 }, 3.7)
      .to(folds, { spine: 1, duration: 1.6 }, 3.9)
      .to(folds, { wings: 1, duration: 1.3 }, 5.0)
      // a breath backwards, then up, around, and into the sun
      .to(view, { y: 0.68, size: 0.9, duration: 0.9, ease: "power1.inOut" }, 6.4)
      .to(view, { size: 0.05, duration: 7, ease: "power1.out" }, 7.2)
      .to(view, { y: 0.27, duration: 3.4, ease: "sine.out" }, 7.2)
      .to(view, { x: 0.71, duration: 3.2, ease: "sine.inOut" }, 7.2)
      .to(view, { pitch: -1.2, duration: 2, ease: "sine.inOut" }, 7.2)
      .to(view, { roll: 0.32, yaw: -0.42, duration: 1.7, ease: "sine.inOut" }, 7.2)
      .to(view, { roll: -0.36, yaw: 0.5, duration: 2.6, ease: "sine.inOut" }, 9.1)
      .to(view, { roll: 0, yaw: 0, duration: 2, ease: "sine.inOut" }, 11.7)
      .to(view, { home: 1, duration: 4.4, ease: "sine.inOut" }, 9.7)
      .to(view, { alpha: 0, duration: 1.1, ease: "none" }, 13.3);
    draw();
    return () => { line.kill(); };
  }, [H, parts]);

  return (
    <svg ref={svg} className="plane" aria-hidden="true">
      <defs>
        {parts.map((f) => (
          <clipPath key={f.id} id={`face-${f.id}`}><polygon points={f.flat.map(([x, y]) => `${x + W},${H - y}`).join(" ")} /></clipPath>
        ))}
      </defs>
      {parts.map((f) => {
        const points = f.flat.map(([x, y]) => `${x + W},${H - y}`).join(" ");
        return (
          <g key={f.id} data-face={f.id}>
            <polygon points={points} fill="#e2cda8" stroke="#e2cda8" strokeWidth=".5" strokeLinejoin="round" />
            <g clipPath={`url(#face-${f.id})`}><image href={src} width={W * 2} height={H} preserveAspectRatio="none" /></g>
            <polygon points={points} fill="#30180e" stroke="#30180e" strokeWidth=".4" opacity="0" />
          </g>
        );
      })}
    </svg>
  );
}
