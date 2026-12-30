"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { file } from "@/lib/base";
import { FLAME_FRAGMENT } from "@/lib/flame";
import { Shader } from "@/lib/gl";
import { noise } from "@/lib/noise";
import { FRAMINGS, framingFor, hang, MEDIA, type Framing, type Hung } from "@/lib/photograph";
import { project, toCss, widthOf, type Quad } from "@/lib/plane";
import { useRaakh } from "@/state/raakh";

const useClientLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const Hanging = createContext<Hung | null>(null);
/** Where the photograph sits on this screen. Null until it has been measured. */
export const usePhotograph = () => useContext(Hanging);

const src = (name: string, framing: string) => file(`/textures/photo-${name}-${framing}.webp`);

function Picture({ name, className }: { name: "letter" | "table"; className: string }) {
  return (
    <picture>
      <source media={MEDIA.tall} srcSet={src(name, "tall")} />
      <source media={MEDIA.square} srcSet={src(name, "square")} />
      <img className={className} src={src(name, "wide")} alt="" decoding="async" fetchPriority={name === "letter" ? "high" : "auto"} />
    </picture>
  );
}

function CandleFlame({ hung }: { hung: Hung }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shade = useRef<HTMLDivElement>(null);
  const { still } = useRaakh();
  const [x, y] = hung.at(hung.f.flame), [, top] = hung.at(hung.f.flameTop);
  const tall = (y - top) * 1.12;
  useEffect(() => {
    const canvas = ref.current!;
    const shader = Shader.create(canvas, FLAME_FRAGMENT);
    let raf = 0, last = 0, seen = true;
    const draw = (t: number) => { shader?.set({ uTime: t, uBreeze: still ? 0.2 : 1 }); shader?.draw(); };
    draw(7);
    if (still) return () => shader?.dispose();
    const watch = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    watch.observe(canvas);
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 32 || !seen || document.hidden) return;
      last = now;
      draw(now / 1000);
      // The whole table dims and lifts with the flame, by a few hundredths.
      const t = now / 1000;
      shade.current!.style.opacity = (0.035 + 0.11 * (1 - noise(t * 0.9, 3)) * noise(t * 0.23, 11) + 0.03 * noise(t * 4.1, 6)).toFixed(3);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); watch.disconnect(); shader?.dispose(); };
  }, [still]);
  const height = tall / 0.72, width = height;
  return (
    <>
      <div ref={shade} className="photo-shade" />
      <canvas ref={ref} width={Math.round(220)} height={Math.round(220)} style={{ position: "absolute", width, height, left: x - width / 2, top: y - height * 0.86 }} />
    </>
  );
}

/** The photograph the site opens on. Its children can lay things onto the surfaces in it. */
export function Photograph({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [hung, setHung] = useState<Hung | null>(null);
  useClientLayout(() => {
    const el = root.current!;
    const measure = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const framing = framingFor(w, h), f: Framing = FRAMINGS[framing];
      setHung({ ...hang(f, w, h), framing, f });
    };
    const size = new ResizeObserver(measure);
    size.observe(el);
    measure();
    return () => size.disconnect();
  }, []);
  return (
    <div ref={root} className="photograph">
      <div className="photo-plates" aria-hidden="true">
        <Picture name="table" className="photo-table" />
        <Picture name="letter" className="photo-shadow" />
        {hung && <CandleFlame hung={hung} />}
      </div>
      <Hanging.Provider value={hung}>{children}</Hanging.Provider>
    </div>
  );
}

/** Something flat, lying on one of the surfaces in the photograph. */
export function Lying({ on, ratio, className = "", children }: { on: (f: Framing) => Quad; /** height over width */ ratio: number; className?: string; children: ReactNode }) {
  const hung = usePhotograph();
  if (!hung) return <div className={className} data-waiting="true">{children}</div>;
  const quad = hung.quad(on(hung.f));
  const w = widthOf(quad), h = w * ratio;
  const style: CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 0", transform: toCss(project(w, h, quad)) };
  return <div className={className} style={style}>{children}</div>;
}
