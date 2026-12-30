import type { Letter, SavedLetter } from "./letter.ts";

/**
 * Everything Raakh remembers lives in this browser's localStorage, and only
 * after the visitor asks for it. Nothing here ever touches the network.
 */
type Box = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const DRAFT = "raakh:draft";
const DRAWER = "raakh:drawer";
const STILL = "raakh:still";

const box = (): Box | null => {
  try { return globalThis.localStorage ?? null; } catch { return null; }
};
const read = <T,>(key: string, b = box()): T | null => {
  try { const v = b?.getItem(key); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
};
const write = (key: string, value: unknown, b = box()): boolean => {
  try { if (!b) return false; b.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
};
const drop = (key: string, b = box()) => { try { b?.removeItem(key); } catch { /* nothing was stored */ } };

export const draft = {
  load: () => read<Letter>(DRAFT),
  save: (letter: Letter) => write(DRAFT, letter),
  remove: () => drop(DRAFT),
};

export const drawer = {
  all: (): SavedLetter[] => { const v = read<SavedLetter[]>(DRAWER); return Array.isArray(v) ? v : []; },
  add(letter: Letter): SavedLetter | null {
    const saved: SavedLetter = { ...letter, id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, keptAt: Date.now() };
    return write(DRAWER, [saved, ...drawer.all()]) ? saved : null;
  },
  remove(id: string): SavedLetter[] {
    const rest = drawer.all().filter((l) => l.id !== id);
    if (rest.length) write(DRAWER, rest); else drop(DRAWER);
    return rest;
  },
};

export const stillChoice = {
  load: () => read<boolean>(STILL),
  save: (v: boolean) => write(STILL, v),
};
