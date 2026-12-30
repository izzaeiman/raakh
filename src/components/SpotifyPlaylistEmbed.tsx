"use client";

import { useEffect, useRef, useState } from "react";
import { EMBEDS, PLAYLIST_EMBED, PLAYLIST_NAME, PLAYLIST_URL, reachable, spotifyApi, stage, type SpotifyController } from "@/lib/players";

export type RadioState = "off" | "loading" | "ready" | "playing" | "away";

const TITLE = `${PLAYLIST_NAME}, Spotify playlist`;

/**
 * Spotify's official player for Mehfil e Gham: the real playlist, its tracks
 * and its own controls. It loads as the radio comes near and never plays by
 * itself.
 *
 * Spotify's embed script places the player and reports when it plays. If only
 * that script is stopped, the same embed goes in as a plain iframe. If Spotify
 * can't be reached at all, the radio links to the playlist instead.
 */
export function SpotifyPlaylistEmbed({ on, onState }: { on: boolean; onState: (s: RadioState) => void }) {
  const slot = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<"player" | "plain" | "away">(EMBEDS ? "player" : "away");
  const report = useRef(onState);
  report.current = onState;

  useEffect(() => {
    if (!on || !EMBEDS) return;
    let live = true;
    let player: SpotifyController | null = null;
    report.current("loading");

    const stop = () => {
      live = false;
      clearTimeout(patience);
      document.removeEventListener("securitypolicyviolation", refused);
      leave();
      player?.destroy();
    };
    const giveUp = () => { if (live) { stop(); setMode("away"); report.current("away"); } };
    const refused = (e: SecurityPolicyViolationEvent) => { if (e.blockedURI.includes("spotify")) giveUp(); };
    const leave = stage.join("radio", () => player?.pause());
    document.addEventListener("securitypolicyviolation", refused);
    // A slow player is left alone as long as Spotify itself can be reached.
    const patience = setTimeout(async () => {
      if (await reachable(PLAYLIST_EMBED)) { if (live) report.current("ready"); } else giveUp();
    }, 15000);

    spotifyApi().then((api) => {
      if (!live || !slot.current) return;
      const el = document.createElement("div");
      slot.current.replaceChildren(el);
      api.createController(el, { url: PLAYLIST_URL, width: "100%", height: 352 }, (c) => {
        if (!live) return c.destroy();
        player = c;
        c.addListener("ready", () => {
          clearTimeout(patience);
          slot.current?.querySelector("iframe")?.setAttribute("title", TITLE);
          if (live) report.current("ready");
        });
        c.addListener("playback_update", (e) => {
          if (!live) return;
          report.current(e.data.isPaused ? "ready" : "playing");
          if (!e.data.isPaused) stage.playing("radio");
        });
      });
    }).catch(async () => {
      if (!live) return;
      if (!(await reachable(PLAYLIST_EMBED))) return giveUp();
      if (!live) return;
      clearTimeout(patience);
      setMode("plain");
      report.current("ready");
    });
    return stop;
  }, [on]);

  if (mode === "away") {
    return (
      <a className="radio-panel" href={PLAYLIST_URL} target="_blank" rel="noreferrer" onClick={() => stage.playing("radio")}>
        <span className="reels" aria-hidden="true"><i /><i /></span>
        <strong>Listen to {PLAYLIST_NAME}</strong>
        <span>Spotify&rsquo;s player can&rsquo;t open on this page. The playlist opens on Spotify instead, in a new tab.</span>
      </a>
    );
  }
  return (
    <div className="spotify">
      {mode === "plain"
        ? <iframe title={TITLE} src={PLAYLIST_EMBED} allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" />
        : <div ref={slot} />}
    </div>
  );
}
