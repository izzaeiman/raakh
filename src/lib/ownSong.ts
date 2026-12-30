import { file } from "./base.ts";
import { OPENING } from "./players.ts";

/** The opening song as a file: the one in public/audio, or one chosen from this device. */
export type SongName = { title: string; singer: string };

const DB = "raakh", STORE = "song", KEY = "opening";

/** Reads the title and singer written inside an MP3 (ID3v2.3 and 2.4). */
export function readTags(bytes: Uint8Array): Partial<SongName> {
  const at = (i: number) => bytes[i] ?? 0;
  if (String.fromCharCode(at(0), at(1), at(2)) !== "ID3" || at(3) < 3) return {};
  const synchsafe = (i: number) => (at(i) << 21) | (at(i + 1) << 14) | (at(i + 2) << 7) | at(i + 3);
  const plain = (i: number) => ((at(i) << 24) | (at(i + 1) << 16) | (at(i + 2) << 8) | at(i + 3)) >>> 0;
  const end = Math.min(bytes.length, 10 + synchsafe(6));
  const found: Partial<SongName> = {};
  let i = at(5) & 0x40 ? 10 + (at(3) === 4 ? synchsafe(10) : plain(10) + 4) : 10;
  while (i + 10 < end) {
    const id = String.fromCharCode(at(i), at(i + 1), at(i + 2), at(i + 3));
    const size = at(3) === 4 ? synchsafe(i + 4) : plain(i + 4);
    if (!/^[A-Z0-9]{4}$/.test(id) || size < 1) break;
    if (id === "TIT2" || id === "TPE1") {
      const kind = at(i + 10), body = bytes.subarray(i + 11, i + 10 + size);
      const code = kind === 3 ? "utf-8" : kind === 2 || (kind === 1 && body[0] === 0xfe) ? "utf-16be" : kind === 1 ? "utf-16le" : "windows-1252";
      const text = new TextDecoder(code).decode(body).replace(/^\ufeff/, "").split("\0")[0].trim();
      if (text) found[id === "TIT2" ? "title" : "singer"] = text;
    }
    i += 10 + size;
  }
  return found;
}

/** The cassette holds one song. A copy is let in by its title, or by its length if it has none. */
export async function isTheSong(song: Blob, lengthOf = secondsIn): Promise<boolean> {
  const { title } = await song.slice(0, 3e6).arrayBuffer().then((b) => readTags(new Uint8Array(b))).catch(() => ({}) as Partial<SongName>);
  if (title) return /\bdo\s+gh?a(r|d|dh)i\s+b(ai|e)tho/i.test(title);
  return Math.abs((await lengthOf(song)) - OPENING.length) <= 3;
}
function secondsIn(song: Blob): Promise<number> {
  return new Promise((resolve) => {
    const src = URL.createObjectURL(song.type.startsWith("audio/") ? song : new Blob([song], { type: "audio/mpeg" })), audio = new Audio();
    const done = (s: number) => { URL.revokeObjectURL(src); resolve(s); };
    audio.onloadedmetadata = () => done(audio.duration);
    audio.onerror = () => done(0);
    audio.preload = "metadata";
    audio.src = src;
  });
}

/** Whether this site carries the MP3. Asks without downloading it. */
export async function fileIsHere(): Promise<boolean> {
  try {
    const r = await fetch(file(OPENING.file), { method: "HEAD" });
    // Some hosts answer a missing file with a page.
    return r.ok && !r.headers.get("content-type")?.includes("text/html");
  } catch { return false; }
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = r.onblocked = () => reject(r.error);
  });
}
async function use<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const t = db.transaction(STORE, mode), r = work(t.objectStore(STORE));
      t.oncomplete = () => resolve(r.result);
      t.onerror = t.onabort = () => reject(t.error);
    });
  } finally { db.close(); }
}
type Kept = { bytes: ArrayBuffer; type: string };
/** Each of these answers quietly when the browser won't store things. */
export const songOnDevice = {
  async keep(song: Blob): Promise<boolean> {
    try {
      const kept: Kept = { bytes: await song.arrayBuffer(), type: song.type };
      await use("readwrite", (s) => s.put(kept, KEY));
      return true;
    } catch { return false; }
  },
  async find(): Promise<Blob | null> {
    try {
      const kept = await use<Kept | undefined>("readonly", (s) => s.get(KEY));
      return kept ? new Blob([kept.bytes], { type: kept.type }) : null;
    } catch { return null; }
  },
  async forget(): Promise<void> {
    try { await use("readwrite", (s) => s.delete(KEY)); } catch { /* nothing was kept */ }
  },
};
