"use client";

import { useEffect, useRef } from "react";
import { pickSource } from "@/lib/sparks";
import { progress, skyAt, world } from "@/lib/world";
import { useRaakh } from "@/state/raakh";

type Bit = { kind: 0 | 1 | 2; x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; seed: number };
const EMBER = 0, ASH = 1, SMOKE = 2;

function glow(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([at, colour]) => r.addColorStop(at, colour));
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Embers, ash and smoke. They rise from whatever is burning, or drift up on their own. */
export function EmberParticles() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { still } = useRaakh();

  useEffect(() => {
    if (still) return;
    const canvas = ref.current!;
    const c = canvas.getContext("2d");
    if (!c) return;
    const spark = glow(32, [[0, "rgba(250,214,164,1)"], [0.16, "rgba(214,132,70,.8)"], [0.4, "rgba(180,92,46,.14)"], [1, "rgba(150,50,20,0)"]]);
    const puff = glow(128, [[0, "rgba(155,146,137,.5)"], [0.5, "rgba(120,108,98,.2)"], [1, "rgba(90,80,72,0)"]]);
    const bits: Bit[] = [];
    let W = 0, H = 0, raf = 0, last = 0, owed = 0, smokeOwed = 0, clean = false;

    const size = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W * ratio; canvas.height = H * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const add = (kind: Bit["kind"], at: { x: number; y: number }) => {
      const r = Math.random();
      bits.push(kind === SMOKE
        ? { kind, ...at, vx: (r - 0.5) * 6, vy: -17 - r * 12, age: 0, life: 4 + r * 3, size: 50 + r * 60, seed: r * 9 }
        : { kind, ...at, vx: (r - 0.5) * 26, vy: -(kind === ASH ? 9 : 16) - Math.random() * 26, age: 0, life: 2.4 + r * 4, size: kind === ASH ? 1.1 + r * 2.4 : 1.5 + r * r * 2.6, seed: r * 40 });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      const want = Math.max(skyAt(progress()).embers * (1 - world.hush), world.fire);
      const limit = (W < 760 ? 16 : 28) * (world.fire > 0 ? 1.8 : 1);
      owed += dt * want * (W < 760 ? 9 : 17) * (1 + world.fire * 3);
      smokeOwed += dt * want * (1.6 + world.fire * 1.6);
      while (owed > 1) {
        owed -= 1;
        if (bits.length > limit) continue;
        const from = pickSource();
        if (!from && world.fire > 0) continue;
        add(from && Math.random() < 0.18 + world.fire * 0.35 ? ASH : EMBER, from ?? { x: Math.random() * W, y: H + 8 });
      }
      while (smokeOwed > 1) { smokeOwed -= 1; const from = pickSource(); if (from) add(SMOKE, from); }
      if (!bits.length) { if (!clean) { c.clearRect(0, 0, W, H); clean = true; } return; }
      clean = false;
      c.clearRect(0, 0, W, H);
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        b.age += dt;
        const t = b.age / b.life;
        if (t >= 1 || b.y < -60) { bits.splice(i, 1); continue; }
        b.vx += Math.sin(now * 0.0011 + b.seed * 3) * 22 * dt;
        b.x += (b.vx + Math.sin(now * 0.0023 + b.seed) * 12) * dt;
        b.y += b.vy * dt;
        if (b.kind === EMBER) {
          c.globalCompositeOperation = "lighter";
          c.globalAlpha = Math.min(1, t * 8) * (1 - t) * (0.6 + 0.4 * Math.sin(now * 0.012 + b.seed * 7));
          const s = b.size * (1.6 - t * 0.7);
          c.drawImage(spark, b.x - s, b.y - s, s * 2, s * 2);
        } else if (b.kind === ASH) {
          c.globalCompositeOperation = "source-over";
          c.globalAlpha = (1 - t) * 0.85;
          c.fillStyle = b.seed > 20 ? "#6d655e" : "#2c2420";
          c.save();
          c.translate(b.x, b.y);
          c.rotate(b.seed + now * 0.0016);
          c.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(now * 0.003 + b.seed)));
          c.beginPath(); c.moveTo(-b.size, -b.size * 0.4); c.lineTo(b.size * 0.4, -b.size); c.lineTo(b.size, b.size * 0.5); c.lineTo(-b.size * 0.3, b.size * 0.8); c.fill();
          c.restore();
        } else {
          c.globalCompositeOperation = "source-over";
          c.globalAlpha = Math.sin(Math.PI * t) * 0.10;
          const s = b.size * (0.6 + t * 1.6);
          c.drawImage(puff, b.x - s, b.y - s, s * 2, s * 2);
        }
      }
      c.globalAlpha = 1;
    };
    size();
    raf = requestAnimationFrame((t) => { last = t; frame(t); });
    window.addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); c.clearRect(0, 0, W, H); };
  }, [still]);

  return <canvas ref={ref} className="embers" aria-hidden="true" />;
}
