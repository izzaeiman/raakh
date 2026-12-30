"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Lying, usePhotograph } from "@/components/Photograph";
import { file } from "@/lib/base";
import { fileDeck, spotifyDeck, type Deck } from "@/lib/deck";
import { excerpt } from "@/lib/mp3";
import { isTheSong, songOnDevice } from "@/lib/ownSong";
import { OPENING, OPENING_FROM, stage } from "@/lib/players";
import { useRaakh } from "@/state/raakh";

type State = "off" | "loading" | "playing" | "paused" | "failed";
/** Where this one song comes from: this site's file, a copy on this device, or Spotify. */
type Source = "looking" | "file" | "device" | "spotify";

const STEPS = 10;

/**
 * The cassette recorder on the table. The cassette in it holds one song, "Do
 * Ghari Baitho" by Mohammed Rafi, and never anything else. Its keys are real
 * buttons laid over the keys in the photograph, and tapping the cassette plays it
 * too. Nothing sounds, and nobody is contacted, until then.
 *
 * With permission to publish it, the site plays an excerpt of the original
 * recording. Without, it plays the same recording through Spotify's own player,
 * which lies along the top of the recorder. Someone with their own copy of this
 * song can press Eject and put it in: that copy is read and remembered on their
 * device, never uploaded, and plays the excerpt with every key working.
 */
export function OpeningSoundtrack() {
  const { room, ritual } = useRaakh();
  const deck = useRef<Deck | null>(null);
  const slot = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const own = useRef<Blob | null>(null);
  const [state, setState] = useState<State>("off");
  const [source, setSource] = useState<Source>("looking");
  /** A file was offered that isn't this song. */
  const [wrong, setWrong] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(STEPS);
  /** iPhones leave volume to the buttons on their side and ignore a page that sets it. */
  const [adjustable, setAdjustable] = useState(true);
  /** The recorder has scrolled away, so the song is looked after from the corner. */
  const [away, setAway] = useState(false);
  const gone = useRef(false);
  /** A tape was put in a moment ago, so its label is written as the visitor watches. */
  const [fresh, setFresh] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const probe = new Audio();
    probe.volume = 0.5;
    setAdjustable(probe.volume === 0.5);
    void (async () => {
      if (OPENING_FROM === "file") return setSource("file");
      own.current = await songOnDevice.find();
      setSource(own.current ? "device" : "spotify");
    })();
    const moved = () => { gone.current = window.scrollY > window.innerHeight * 0.4; setAway(gone.current); };
    moved();
    window.addEventListener("scroll", moved, { passive: true });
    return () => window.removeEventListener("scroll", moved);
  }, []);

  const eject = () => { deck.current?.eject(); deck.current = null; };
  const load = async () => {
    eject();
    setWrong(false);
    setState("loading");
    const song = source === "device" ? own.current : null;
    let blob = song;
    if (song) {
      const part = excerpt(new Uint8Array(await song.arrayBuffer()), OPENING.part.from, OPENING.part.to);
      // Phones sometimes label a sent MP3 as a video. The sound inside is the same.
      blob = part ? new Blob([part], { type: "audio/mpeg" }) : song.type.startsWith("audio/") ? song : new Blob([song], { type: "audio/mpeg" });
      if (own.current !== song) return;
    }
    const on = {
      playing: () => { setState("playing"); stage.playing("opening"); },
      paused: () => setState("paused"),
      ended: () => { if (gone.current) setState("off"); else deck.current?.play(); },
      failed: () => { deck.current = null; setState("failed"); },
    };
    deck.current = blob
      ? fileDeck(URL.createObjectURL(blob), on)
      : source === "file" ? fileDeck(file(OPENING.file), on) : spotifyDeck(slot.current!, on);
    deck.current.volume(volume / STEPS);
    deck.current.mute(muted);
    deck.current.play();
  };
  const toggle = () => {
    if (!deck.current) return void load();
    if (state === "playing") deck.current.pause(); else deck.current.play();
  };
  const mute = () => { deck.current?.mute(!muted); setMuted(!muted); };
  const turn = (by: number) => {
    const next = Math.max(0, Math.min(STEPS, volume + by));
    deck.current?.volume(next / STEPS);
    deck.current?.mute(false);
    setVolume(next);
    setMuted(false);
  };
  const putIn = async (song: Blob) => {
    if (!(await isTheSong(song))) return setWrong(true);
    eject();
    own.current = song;
    setWrong(false);
    setState("off");
    setSource("device");
    setFresh(true);
    void songOnDevice.keep(song);
  };
  const takeOut = () => {
    eject();
    own.current = null;
    void songOnDevice.forget();
    setState("off");
    setFresh(false);
    setSource("spotify");
  };

  useEffect(() => stage.join("opening", () => deck.current?.pause()), []);
  useEffect(() => () => eject(), []);

  const covered = room !== null || ritual !== null;
  const hung = usePhotograph();
  const caption = hung?.at(hung.f.recorder[0]), corner = hung?.at(hung.f.recorder[1]);
  const knob = hung?.at(hung.f.knob);
  const loaded = state === "loading" || state === "playing" || state === "paused";
  const level = Math.round((volume / STEPS) * 100);

  // Spotify's player lies along the top edge of the recorder, at the same angle.
  const angle = caption && corner ? Math.atan2(corner[1] - caption[1], corner[0] - caption[0]) : 0;
  const long = caption && corner ? Math.round(Math.max(270, Math.min(330, Math.hypot(corner[0] - caption[0], corner[1] - caption[1]) * 0.86))) : 300;
  const strip = source === "spotify" && loaded && !covered;

  const slope = caption && corner ? { left: caption[0] + 6, top: caption[1] - 34, rotate: `${angle}rad` } : undefined;
  const writing = (
    <Lying on={(f) => f.label} ratio={0.42} className={fresh ? "cassette-label written" : "cassette-label"}>
      <span aria-hidden="true">{OPENING.title}</span><span aria-hidden="true">{OPENING.singer}</span>
    </Lying>
  );
  const reels = hung?.f.reels.map((r, i) => {
    const [x, y] = hung.at(r), wide = (corner![0] - caption![0]) * 0.037;
    return <i key={i} className="reel" aria-hidden="true" style={{ left: x, top: y, width: wide, height: wide }} />;
  });
  /** Every key works with a file. Spotify's player brings its own controls instead. */
  const full = source === "file" || source === "device";
  const says = wrong ? "is the only song this cassette holds" : state === "failed" && full ? "That file won't play" : state === "failed" ? null : OPENING.singer;
  const word = state === "playing" ? "Pause" : state === "loading" ? "Wait" : "Play";

  return (
    <aside className="opening-song" data-playing={state === "playing"} data-source={source} aria-label="Opening song">
      <p className="opening-name" style={{ ...slope, visibility: strip && !away ? "hidden" : undefined }}>
        <strong>{OPENING.title}</strong>
        {says ? <span>{says}</span> : <a href={OPENING.spotify} target="_blank" rel="noopener">Listen on Spotify</a>}
      </p>
      {writing}{reels}
      <Lying on={(f) => f.label} ratio={0.42} className="cassette">
        <button type="button" tabIndex={-1} aria-hidden="true" onClick={toggle} disabled={state === "loading" || source === "looking"} />
      </Lying>
      {knob && adjustable && full && (
        <i className="volume-mark" aria-hidden="true" style={{ left: knob[0], top: knob[1], height: hung!.w * hung!.f.knobSize, rotate: `${(muted ? 0 : volume / STEPS) * 270 - 135}deg` }} />
      )}
      <Lying on={(f) => f.keys} ratio={0.125} className="recorder-keys">
        {source === "file" ? <span aria-hidden="true" /> : (
          <button type="button" className="red-key" aria-label={source === "device" ? "Eject: take your copy out" : `Eject: put in your own copy of ${OPENING.title}`} onClick={() => source === "device" ? takeOut() : picker.current?.click()}>Eject</button>
        )}
        <button type="button" className="opening-play" onClick={toggle} disabled={state === "loading" || source === "looking"}>{word}</button>
        {full ? <button type="button" aria-pressed={muted} onClick={mute}>{muted ? "Unmute" : "Mute"}</button> : <span aria-hidden="true" />}
        {full && adjustable ? <button type="button" aria-label="Vol − (volume down)" aria-disabled={volume === 0} onClick={() => turn(-1)}>Vol &minus;</button> : <span aria-hidden="true" />}
        {full && adjustable ? <button type="button" aria-label="Vol + (volume up)" aria-disabled={volume === STEPS} onClick={() => turn(1)}>Vol +</button> : <span aria-hidden="true" />}
      </Lying>
      <p className="sr-only" role="status">{state === "failed" ? "The song won't play here" : state === "off" ? "" : muted ? "Muted" : adjustable && full ? `Volume ${level}%` : ""}</p>
      <input
        ref={picker} type="file" hidden aria-label={`Your own copy of ${OPENING.title}`} accept="audio/*,.mp3,.mpeg,.m4a,.aac,.ogg,.opus,.wav"
        onChange={(e) => { const song = e.target.files?.[0]; e.target.value = ""; if (song) void putIn(song); }}
      />
      {mounted && createPortal(
        <>
          <div
            className="strip" data-shown={strip} data-away={away} inert={!strip} role="group" aria-label={`${OPENING.title}, on Spotify`}
            style={{ width: long, ...(away || !caption ? {} : { translate: `${Math.round(caption[0]) + 6}px ${Math.round(caption[1]) - 86}px`, rotate: `${angle}rad` }) }}
          >
            <div ref={slot} />
          </div>
          {away && full && loaded && !ritual && (
            <button type="button" className="song-tab" data-playing={state === "playing"} disabled={state === "loading"} onClick={toggle}>
              <span className="reels" aria-hidden="true"><i /><i /></span>
              <span>{word} <b>{OPENING.title}</b></span>
            </button>
          )}
        </>, document.body)}
    </aside>
  );
}
