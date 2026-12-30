"use client";

import gsap from "gsap";
import { useEffect, useRef, useState } from "react";
import { world } from "@/lib/world";
import { useRaakh } from "@/state/raakh";

const THOUGHTS = [
  "What would you put down first, if no one were watching?",
  "Whose voice do you still hear in quiet rooms?",
  "What did today ask of you that you never agreed to?",
  "Which memory is softer than it used to be?",
  "What are you still waiting for permission to feel?",
  "If this feeling could sit beside you, what would it say?",
  "What have you already survived that you once thought you couldn't?",
  "What is one thing you do not have to decide tonight?",
];

type Drop = { x: number; y: number; r: number; v: number; wait: number };

/** Rain falling past a window at night, with drops gathering and running down the glass. */
function RainOnGlass() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { still } = useRaakh();
  useEffect(() => {
    const canvas = ref.current!;
    const view = canvas.getContext("2d");
    const glass = document.createElement("canvas");
    const g = glass.getContext("2d");
    if (!view || !g) return;
    let W = 0, H = 0, raf = 0, last = 0;
    let running: Drop[] = [];
    let falling: { x: number; y: number; z: number }[] = [];
    const any = (n: number) => Math.random() * n;

    // A bead of water shows the room behind it upside down: dark above, lamplight below.
    const bead = (d: Drop, long = 1.25) => {
      const { x, y, r } = d;
      const fill = g.createLinearGradient(0, y - r * long, 0, y + r * long);
      fill.addColorStop(0, "rgba(12,9,8,.62)"); fill.addColorStop(0.55, "rgba(120,72,46,.34)"); fill.addColorStop(1, "rgba(246,196,138,.62)");
      g.fillStyle = fill;
      g.beginPath(); g.ellipse(x, y, r, r * long, 0, 0, 7); g.fill();
      if (r > 1.6) { g.fillStyle = "rgba(255,244,226,.75)"; g.beginPath(); g.ellipse(x - r * 0.34, y - r * long * 0.4, r * 0.2, r * 0.3, 0.5, 0, 7); g.fill(); }
    };
    const mist = (n: number) => { for (let i = 0; i < n; i++) bead({ x: any(W), y: any(H), r: 0.5 + Math.random() ** 4 * 3.4, v: 0, wait: 0 }, 1 + any(0.35)); };
    const streaks = (dt: number) => {
      view.lineCap = "round";
      for (const f of falling) {
        f.y += (900 + f.z * 900) * dt; f.x -= (70 + f.z * 60) * dt;
        if (f.y > H + 60) { f.y = -60 - any(200); f.x = any(W * 1.15); }
        view.strokeStyle = `rgba(233,205,172,${0.05 + f.z * 0.12})`;
        view.lineWidth = 0.6 + f.z * 0.9;
        view.beginPath(); view.moveTo(f.x, f.y); view.lineTo(f.x + 3 + f.z * 3, f.y - 26 - f.z * 46); view.stroke();
      }
    };
    const size = () => {
      const k = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      for (const c of [canvas, glass]) { c.width = W * k; c.height = H * k; }
      view.setTransform(k, 0, 0, k, 0, 0); g.setTransform(k, 0, 0, k, 0, 0);
      running = Array.from({ length: W < 760 ? 9 : 22 }, () => ({ x: any(W), y: any(H), r: 3 + any(3), v: 0, wait: any(6) }));
      falling = Array.from({ length: W < 760 ? 70 : 170 }, () => ({ x: any(W * 1.15), y: any(H), z: Math.random() }));
      mist(Math.round((W * H) / 1500));
      draw(0);
    };
    const draw = (dt: number) => {
      view.clearRect(0, 0, W, H);
      streaks(dt);
      view.drawImage(glass, 0, 0, W, H);
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 30 || document.hidden) return;
      const dt = Math.min(0.06, (now - last) / 1000);
      last = now;
      for (const d of running) {
        d.wait -= dt;
        if (d.wait > 0) continue;
        if (Math.random() < 0.012) { d.v *= 0.1; d.wait = any(0.7); }
        d.v = Math.min(d.v + dt * 240, 90 + d.r * 34);
        const from = d.y;
        d.y += d.v * dt; d.x += Math.sin(d.y * 0.045 + d.r * 9) * 0.55;
        // it wipes the glass as it runs, and leaves a broken thread of beads
        g.clearRect(d.x - d.r * 1.2, from - d.r * 2, d.r * 2.4, d.y - from + d.r * 4);
        if (Math.random() < 0.3) bead({ ...d, x: d.x + any(1.4) - 0.7, y: from - d.r * 2.6, r: 0.6 + any(1.3) }, 1.7);
        bead(d, 1.5);
        if (d.y > H + 20) Object.assign(d, { x: any(W), y: -12, v: 0, r: 3 + any(3), wait: any(4) });
      }
      mist(2);
      draw(dt);
    };
    size();
    if (!still) raf = requestAnimationFrame(frame);
    window.addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, [still]);
  return <canvas ref={ref} className="rain" aria-hidden="true" />;
}

/** For anyone who would rather not write: weather, a breath to follow, and one question at a time. */
export function QuietRoom() {
  const { toggleSound, sounds, still } = useRaakh();
  const [view, setView] = useState<"rain" | "sea">("rain");
  const [breathing, setBreathing] = useState(false);
  const [phase, setPhase] = useState<"in" | "out">("in");
  const [thought, setThought] = useState(0);
  const sound = view === "rain" ? "rain" : "ocean";

  useEffect(() => { gsap.to(world, { overwrite: "auto", heldAt: view === "rain" ? 0.52 : 0.985, duration: 5, ease: "sine.inOut" }); }, [view]);
  useEffect(() => () => { toggleSound("rain", false); toggleSound("ocean", false); gsap.to(world, { breath: 0, duration: 1 }); }, [toggleSound]);
  useEffect(() => {
    if (!breathing) return;
    let timer = 0;
    const step = (next: "in" | "out") => {
      setPhase(next);
      if (!still) gsap.to(world, { breath: next === "in" ? 1 : 0, duration: next === "in" ? 4 : 6, ease: "sine.inOut" });
      timer = window.setTimeout(() => step(next === "in" ? "out" : "in"), next === "in" ? 4000 : 6000);
    };
    step("in");
    return () => { clearTimeout(timer); gsap.to(world, { breath: 0, duration: 1.5 }); };
  }, [breathing, still]);

  const look = (next: "rain" | "sea") => {
    if (next === view) return;
    if (sounds[sound]) { toggleSound(sound, false); toggleSound(next === "rain" ? "rain" : "ocean", true); }
    setView(next);
  };

  return (
    <div className="quiet-room" data-view={view}>
      {view === "rain" && <RainOnGlass />}
      <div className="views" role="group" aria-label="View from the window">
        <button type="button" className="quiet-button" aria-pressed={view === "rain"} onClick={() => look("rain")}>Rain at the window</button>
        <button type="button" className="quiet-button" aria-pressed={view === "sea"} onClick={() => look("sea")}>Evening by the sea</button>
        <button type="button" className="quiet-button" aria-pressed={sounds[sound]} onClick={() => toggleSound(sound)}>{sounds[sound] ? "Turn the sound off" : view === "rain" ? "Hear the rain" : "Hear the sea"}</button>
      </div>
      <div className="breath" data-on={breathing} data-phase={phase}>
        <span aria-hidden="true" />
        <button type="button" onClick={() => setBreathing(!breathing)}>
          {breathing ? <><strong aria-live="off">{phase === "in" ? "Breathe in" : "And out"}</strong><small>Tap to stop</small></> : <strong>Breathe with me</strong>}
        </button>
      </div>
      <p className="thought line" aria-live="polite" key={thought}>{THOUGHTS[thought]}</p>
      <button type="button" className="text-button" onClick={() => setThought((thought + 1) % THOUGHTS.length)}>Another thought</button>
      <p className="quiet">You don&rsquo;t have to answer. The radio is in the corner if you want company.</p>
    </div>
  );
}
