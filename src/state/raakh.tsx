"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { setSound, type SoundId } from "@/lib/ambience";
import { emptyLetter, isBlank, type Letter } from "@/lib/letter";
import { draft, stillChoice } from "@/lib/storage";

export const ROOMS = ["quiet-room", "younger-self", "dictionary", "drawer"] as const;
export type Room = (typeof ROOMS)[number];
export type Ritual = "burn" | "fly" | "water" | "keep";

type Raakh = {
  letter: Letter;
  write: (change: Partial<Letter>) => void;
  clear: () => void;
  keepingDraft: boolean;
  /** Returns false if this browser would not store it. */
  keepDraft: (on: boolean) => boolean;
  room: Room | null;
  enter: (room: Room | null) => void;
  ritual: Ritual | null;
  setRitual: (r: Ritual | null) => void;
  /** Calm mode: no camera moves, flicker or particles. */
  still: boolean;
  setStill: (on: boolean) => void;
  sounds: Record<SoundId, boolean>;
  toggleSound: (id: SoundId, on?: boolean) => void;
};

const Context = createContext<Raakh | null>(null);

export function useRaakh(): Raakh {
  const value = useContext(Context);
  if (!value) throw new Error("useRaakh must be used inside RaakhProvider");
  return value;
}

const roomFromHash = (): Room | null => ROOMS.find((r) => `#${r}` === window.location.hash) ?? null;

export function RaakhProvider({ children }: { children: ReactNode }) {
  const [letter, setLetter] = useState<Letter>(emptyLetter);
  const [keepingDraft, setKeeping] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [ritual, setRitual] = useState<Ritual | null>(null);
  const [still, setStillState] = useState(false);
  const [sounds, setSounds] = useState<Record<SoundId, boolean>>({ fire: false, rain: false, ocean: false });
  const ready = useRef(false);

  useEffect(() => {
    const saved = draft.load();
    if (saved) { setLetter({ ...emptyLetter, ...saved }); setKeeping(true); }
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStillState(stillChoice.load() ?? query.matches);
    const onQuery = () => { if (stillChoice.load() === null) setStillState(query.matches); };
    const onHash = () => setRoom(roomFromHash());
    onHash();
    query.addEventListener("change", onQuery);
    window.addEventListener("hashchange", onHash);
    ready.current = true;
    return () => { query.removeEventListener("change", onQuery); window.removeEventListener("hashchange", onHash); };
  }, []);

  useEffect(() => { document.documentElement.dataset.still = String(still); }, [still]);

  useEffect(() => {
    if (!ready.current || !keepingDraft) return;
    const timer = setTimeout(() => draft.save(letter), 400);
    return () => clearTimeout(timer);
  }, [letter, keepingDraft]);

  // A reload would lose writing that is not kept as a draft, so let the browser ask first.
  useEffect(() => {
    if (keepingDraft || isBlank(letter)) return;
    const ask = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [letter, keepingDraft]);

  const write = useCallback((change: Partial<Letter>) => setLetter((l) => ({ ...l, ...change })), []);
  const clear = useCallback(() => {
    setLetter((l) => ({ ...emptyLetter, paper: l.paper, hand: l.hand }));
    setKeeping(false);
    draft.remove();
  }, []);
  const keepDraft = useCallback((on: boolean) => {
    if (!on) { draft.remove(); setKeeping(false); return true; }
    const ok = draft.save(letter);
    setKeeping(ok);
    return ok;
  }, [letter]);
  const enter = useCallback((next: Room | null) => {
    setRoom(next);
    const url = next ? `#${next}` : window.location.pathname + window.location.search;
    try { window.history.replaceState(null, "", url); } catch { /* the address is only a convenience */ }
  }, []);
  const setStill = useCallback((on: boolean) => { setStillState(on); stillChoice.save(on); }, []);
  const soundsNow = useRef(sounds);
  soundsNow.current = sounds;
  const toggleSound = useCallback((id: SoundId, on?: boolean) => {
    const next = on ?? !soundsNow.current[id];
    setSounds((s) => ({ ...s, [id]: next }));
    // Show what is really playing, even if the browser refuses.
    void setSound(id, next).then((playing) => { if (playing !== next) setSounds((s) => ({ ...s, [id]: playing })); });
  }, []);

  const value = useMemo(
    () => ({ letter, write, clear, keepingDraft, keepDraft, room, enter, ritual, setRitual, still, setStill, sounds, toggleSound }),
    [letter, write, clear, keepingDraft, keepDraft, room, enter, ritual, still, setStill, sounds, toggleSound],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
