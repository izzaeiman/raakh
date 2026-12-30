import { file } from "./base";

/** Three quiet loops, generated for Raakh, each with its own switch. */
export const SOUNDS = [
  { id: "fire", label: "Fire" },
  { id: "rain", label: "Rain" },
  { id: "ocean", label: "Ocean" },
] as const;
export type SoundId = (typeof SOUNDS)[number]["id"];

const LEVEL = 0.5;
const players = new Map<SoundId, HTMLAudioElement>();
const fades = new Map<SoundId, number>();

function fade(id: SoundId, audio: HTMLAudioElement, to: number, then?: () => void) {
  cancelAnimationFrame(fades.get(id) ?? 0);
  const from = audio.volume, start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / 900);
    audio.volume = from + (to - from) * t;
    if (t < 1) fades.set(id, requestAnimationFrame(step)); else then?.();
  };
  fades.set(id, requestAnimationFrame(step));
}

/** Resolves to whether the sound is really playing. */
export async function setSound(id: SoundId, on: boolean): Promise<boolean> {
  let audio = players.get(id);
  if (!on) {
    if (audio) { const a = audio; fade(id, a, 0, () => a.pause()); }
    return false;
  }
  if (!audio) {
    audio = new Audio(file(`/audio/${id}.mp3`));
    audio.loop = true;
    audio.volume = 0;
    players.set(id, audio);
  }
  try {
    await audio.play();
    fade(id, audio, LEVEL);
    return true;
  } catch {
    return false;
  }
}
