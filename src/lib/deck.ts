import { EMBEDS, OPENING, spotifyApi, type SpotifyController } from "./players.ts";

/** What the cassette recorder's keys drive, whichever way the song arrives. */
export type Deck = { play(): void; pause(): void; volume(v: number): void; mute(m: boolean): void; eject(): void };
export type DeckEvents = { playing(): void; paused(): void; ended(): void; failed(): void };

/** Seconds the song takes to come in and to go out */
const FADE = 1.6;

/** The excerpt from a file, easing in and out. */
export function fileDeck(src: string, on: DeckEvents): Deck {
  const audio = new Audio(src);
  let live = true, level = 1;
  const ease = () => {
    const left = (audio.duration || Infinity) - audio.currentTime;
    audio.volume = level * Math.max(0, Math.min(1, audio.currentTime / FADE, left / FADE));
  };
  audio.ontimeupdate = audio.onseeking = ease;
  const easing = setInterval(() => { if (!audio.paused) ease(); }, 40);
  audio.onplaying = () => { if (live) on.playing(); };
  audio.onpause = () => { if (live && !audio.ended) on.paused(); };
  audio.onended = () => { if (live) on.ended(); };
  audio.onerror = () => { if (live) on.failed(); };
  return {
    play: () => { ease(); audio.play().catch(() => { if (live && !audio.error) on.paused(); }); },
    pause: () => audio.pause(),
    volume: (v) => { level = v; if (!audio.paused) ease(); },
    mute: (m) => { audio.muted = m; },
    eject: () => { live = false; clearInterval(easing); audio.pause(); if (src.startsWith("blob:")) URL.revokeObjectURL(src); },
  };
}

/**
 * The same recording from Spotify, in Spotify's own player, for sites that may
 * not publish the file. Spotify decides how much each listener hears, and gives
 * other pages no volume or mute, so the recorder leaves those keys blank.
 */
export function spotifyDeck(slot: HTMLElement, on: DeckEvents): Deck {
  let live = true, ready = false, wanted = false, heard = false;
  let player: SpotifyController | null = null;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const eject = () => {
    live = false;
    clearTimeout(waiting);
    document.removeEventListener("securitypolicyviolation", refused);
    player?.destroy();
    slot.replaceChildren();
  };
  const fail = () => { if (live) { eject(); on.failed(); } };
  const refused = (e: SecurityPolicyViolationEvent) => { if (e.blockedURI.includes("spotify")) fail(); };
  const begin = () => {
    if (heard) player!.resume(); else player!.play();
    // Some browsers want a second tap once the player has loaded. Offer Play again.
    clearTimeout(waiting);
    waiting = setTimeout(() => { if (live) on.paused(); }, 6000);
  };
  document.addEventListener("securitypolicyviolation", refused);
  waiting = setTimeout(fail, EMBEDS ? 15000 : 0);
  if (EMBEDS) spotifyApi().then((api) => {
    if (!live) return;
    const el = document.createElement("div");
    slot.replaceChildren(el);
    api.createController(el, { url: OPENING.spotify, width: "100%", height: 80 }, (c) => {
      if (!live) return c.destroy();
      player = c;
      c.addListener("ready", () => {
        ready = true;
        clearTimeout(waiting);
        slot.querySelector("iframe")?.setAttribute("title", `${OPENING.title}, ${OPENING.singer}, on Spotify`);
        if (live && wanted) begin();
      });
      c.addListener("playback_update", (e) => {
        if (!live) return;
        if (!e.data.isPaused) { heard = true; clearTimeout(waiting); on.playing(); }
        else if (heard) on.paused();
      });
    });
  }).catch(fail);
  return {
    play: () => { wanted = true; if (ready) begin(); },
    pause: () => { wanted = false; if (ready) { clearTimeout(waiting); player!.pause(); } },
    volume: () => {},
    mute: () => {},
    eject,
  };
}
