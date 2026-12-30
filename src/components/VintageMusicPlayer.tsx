"use client";

import { useEffect, useRef, useState } from "react";
import { file } from "@/lib/base";
import { goTo } from "@/lib/go";
import { EMBEDS, PLAYLIST_NAME, PLAYLIST_URL } from "@/lib/players";
import { useRaakh } from "@/state/raakh";
import { SpotifyPlaylistEmbed, type RadioState } from "@/components/SpotifyPlaylistEmbed";

const STATIONS = [
  { name: "Nostalgia", line: "For the years that only come back as songs.", prompt: "A memory I cannot stop revisiting." },
  { name: "Heartbreak", line: "For what ended before you were ready.", prompt: "Something I wish had happened differently." },
  { name: "Longing", line: "For the one you still look for in a crowd.", prompt: "Someone I still miss." },
  { name: "Acceptance", line: "For what you have stopped arguing with.", prompt: "Something I am finally ready to release." },
  { name: "Hope", line: "For the person you are slowly becoming.", prompt: "A version of myself I had to leave behind." },
  { name: "Peace", line: "For an evening that asks nothing of you.", prompt: "An apology I owe myself." },
] as const;

const SAYS: Record<RadioState, string> = {
  off: "Off", loading: "Warming up", ready: "Ready", playing: "Playing on Spotify", away: "Plays on Spotify",
};

/** The empty place in the journey where the radio stands. */
export function MusicSection() {
  return (
    <section id="listen" tabIndex={-1} data-sky="0.5,0.6" className="listen" aria-labelledby="listen-title">
      <h2 id="listen-title" className="line" data-rise>Some feelings sound like a song.</h2>
      <p className="quiet" data-rise>{PLAYLIST_NAME}, a playlist for the hours after everyone has gone home.</p>
      <div id="radio-slot" />
      <div className="onward">
        <button type="button" className="gold-button" onClick={() => goTo("release")}>I&rsquo;m ready to let it go</button>
        <button type="button" className="text-button" onClick={() => goTo("write")}>or go back to the letter</button>
      </div>
    </section>
  );
}

/**
 * One radio for the whole site. It stands in its place on the page and, when
 * that is out of sight, waits in the corner. It never leaves its spot in the
 * DOM, so a song keeps playing wherever the visitor goes.
 */
export function VintageMusicPlayer() {
  const { room, ritual, write, enter } = useRaakh();
  const radio = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<RadioState>(EMBEDS ? "off" : "away");
  /** The player loads once, when the radio is a screen away or is opened from its corner. */
  const [near, setNear] = useState(false);
  const [station, setStation] = useState(0);
  const [home, setHome] = useState({ top: 0, left: 0, width: 0 });
  const [inPlace, setInPlace] = useState(false);
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const slot = document.getElementById("radio-slot")!;
    const el = radio.current!;
    const measure = () => {
      if (el.dataset.dock === "no") slot.style.height = `${el.offsetHeight}px`;
      const r = slot.getBoundingClientRect();
      setHome((h) => {
        const next = { top: Math.round(r.top + window.scrollY), left: Math.round(r.left), width: Math.round(r.width) };
        return h.top === next.top && h.left === next.left && h.width === next.width ? h : next;
      });
    };
    const size = new ResizeObserver(measure);
    size.observe(document.body); size.observe(slot); size.observe(el);
    const shown = new IntersectionObserver(([e]) => setInPlace(e.isIntersecting));
    shown.observe(slot);
    const coming = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); coming.disconnect(); } }, { rootMargin: "100% 0px" });
    coming.observe(slot);
    const landing = document.querySelector(".landing")!;
    const gone = new IntersectionObserver(([e]) => setPast(!e.isIntersecting));
    gone.observe(landing);
    measure();
    return () => { size.disconnect(); shown.disconnect(); coming.disconnect(); gone.disconnect(); };
  }, []);

  const docked = !inPlace || room !== null || ritual !== null;
  useEffect(() => { if (!docked) setOpen(false); }, [docked]);
  const putAway = () => { setOpen(false); requestAnimationFrame(() => document.querySelector<HTMLElement>(".radio-tab")?.focus()); };
  useEffect(() => { if (open) setNear(true); }, [open]);
  useEffect(() => { if (open) radio.current?.querySelector<HTMLElement>(".radio-head button")?.focus({ preventScroll: true }); }, [open]);
  const showTab = docked && !open && (past || room !== null);
  const tuned = STATIONS[station];
  const begin = () => { write({ prompt: tuned.prompt }); setOpen(false); if (room) enter(null); setTimeout(() => goTo("write"), 60); };

  return (
    <>
      <div
        ref={radio} className="radio" data-dock={docked ? (open ? "open" : "away") : "no"} data-playing={state === "playing"}
        onKeyDown={(e) => { if (e.key === "Escape" && docked) putAway(); }}
        inert={docked && !open} role="region" aria-label={`Radio, ${PLAYLIST_NAME}`}
        style={docked ? undefined : { top: home.top, left: home.left, width: home.width }}
      >
        <div className="radio-face">
          <div className="radio-head">
            <p className="radio-name">{PLAYLIST_NAME}</p>
            <p className="radio-state" role="status"><i aria-hidden="true" />{SAYS[state]}</p>
            {docked && <button type="button" onClick={putAway}>Put away</button>}
          </div>
          <div className="radio-window">
            <SpotifyPlaylistEmbed on={near} onState={setState} />
            {EMBEDS && state !== "away" && (
              <div className="radio-deck">
                <span className="reels" aria-hidden="true"><i /><i /></span>
                <p>Only hearing previews? Sign in to Spotify in this browser, or <a href={PLAYLIST_URL} target="_blank" rel="noreferrer">open the playlist on Spotify</a>.</p>
              </div>
            )}
          </div>
          <div className="radio-tuner">
            <img src={file("/textures/knob.webp")} alt="" width={76} height={76} loading="lazy" style={{ rotate: `${-125 + station * 50}deg` }} />
            <fieldset className="dial" style={{ "--at": `${((station + 0.5) / STATIONS.length) * 100}%` } as React.CSSProperties}>
              <legend className="sr-only">Tune by feeling</legend>
              {STATIONS.map((s, i) => (
                <label key={s.name}><input type="radio" name="station" checked={station === i} onChange={() => setStation(i)} /><span>{s.name}</span></label>
              ))}
            </fieldset>
            <p className="tuned" aria-live="polite">{tuned.line} <button type="button" className="text-button" onClick={begin}>Write from here</button></p>
          </div>
        </div>
      </div>
      {showTab && (
        <button type="button" className="radio-tab" data-playing={state === "playing"} onClick={() => setOpen(true)}>
          <span className="reels" aria-hidden="true"><i /><i /></span>
          <span>{state === "playing" ? `Playing ${PLAYLIST_NAME}` : PLAYLIST_NAME}</span>
          <span className="sr-only">, open the radio</span>
        </button>
      )}
    </>
  );
}
