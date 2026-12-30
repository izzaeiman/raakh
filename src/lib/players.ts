/**
 * Two separate things play music in Raakh. The cassette holds one song, "Do Ghari
 * Baitho". The radio, much further down, holds the Mehfil e Gham playlist. They
 * share nothing but the rule that both never sound at once.
 */
export const PLAYLIST_ID = "7Kt75Ed5Nf4uDjuWYi50Xg";
export const PLAYLIST_URL = `https://open.spotify.com/playlist/${PLAYLIST_ID}`;
/** The official embed of the same playlist. */
export const PLAYLIST_EMBED = `https://open.spotify.com/embed/playlist/${PLAYLIST_ID}`;
export const PLAYLIST_NAME = "Mehfil e Gham";
/** Off where the page is known to block other sites' players. */
export const EMBEDS = process.env.NEXT_PUBLIC_EMBEDS !== "off";
/** The cassette holds this one song, always. */
export const OPENING = {
  title: "Do Ghari Baitho",
  singer: "Mohammed Rafi",
  /** The part of the recording that opens Raakh, in seconds */
  part: { from: 26, to: 46 },
  /** How long the whole recording is, to recognise a copy that carries no title */
  length: 211,
  /** That part, copied out of the original by scripts/song.ts */
  file: "/audio/do-ghari-betho-excerpt.mp3",
  /** The same recording on Spotify, listed as "Do Ghadi Baitho - Geet" */
  spotify: "https://open.spotify.com/track/13P4bNFTFzAuYUGKLspwd7",
};
export const OPENING_FROM = (process.env.NEXT_PUBLIC_SONG || "file") as "file" | "spotify";

export type SpotifyController = {
  addListener(event: "ready" | "playback_update", fn: (e: { data: { isPaused: boolean; duration: number; position: number } }) => void): void;
  play(): void; pause(): void; resume(): void; togglePlay(): void; destroy(): void;
};
type SpotifyApi = { createController(el: HTMLElement, options: Record<string, unknown>, ready: (c: SpotifyController) => void): void };

declare global {
  interface Window {
    onSpotifyIframeApiReady?: (api: SpotifyApi) => void;
  }
}

export function script(src: string, attach: (done: () => void) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The player took too long to answer.")), 12000);
    attach(() => { clearTimeout(timer); resolve(); });
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onerror = () => { clearTimeout(timer); el.remove(); reject(new Error("The player could not be reached.")); };
    document.head.append(el);
  });
}

let spotify: Promise<SpotifyApi> | null = null;
export function spotifyApi(): Promise<SpotifyApi> {
  let api: SpotifyApi;
  spotify ??= script("https://open.spotify.com/embed/iframe-api/v1", (done) => {
    window.onSpotifyIframeApiReady = (a) => { api = a; done(); };
  }).then(() => api, (e) => { spotify = null; throw e; });
  return spotify;
}

/** Whether this browser can reach an address at all. The answer itself stays unreadable. */
export const reachable = (url: string) => fetch(url, { mode: "no-cors", credentials: "omit", signal: AbortSignal.timeout(8000) }).then(() => true, () => false);

/** Two songs never play over each other: starting one pauses the rest. */
const pausers = new Map<string, () => void>();
export const stage = {
  join(name: string, pause: () => void) { pausers.set(name, pause); return () => { pausers.delete(name); }; },
  playing(name: string) { pausers.forEach((pause, other) => { if (other !== name) pause(); }); },
};
