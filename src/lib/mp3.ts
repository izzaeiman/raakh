/** Kilobits a second for MPEG-1 Layer III, by the index in each frame's header. */
const RATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const HERTZ = [44100, 48000, 32000];

/**
 * Lifts one part out of an MP3 without decoding it or changing the sound. An
 * MP3 is a row of short independent frames, so the excerpt is simply the frames
 * between two moments, copied as they are. Returns null for anything else.
 */
export function excerpt(bytes: Uint8Array, from: number, to: number): Uint8Array<ArrayBuffer> | null {
  let i = 0;
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) i = 10 + ((bytes[6] << 21) | (bytes[7] << 14) | (bytes[8] << 7) | bytes[9]);
  const frame = (at: number) => {
    if (bytes[at] !== 0xff || (bytes[at + 1] & 0xfe) !== 0xfa) return null;
    const rate = RATES[bytes[at + 2] >> 4], hertz = HERTZ[(bytes[at + 2] >> 2) & 3];
    return rate && hertz ? { size: Math.floor((144000 * rate) / hertz) + ((bytes[at + 2] >> 1) & 1), length: 1152 / hertz } : null;
  };
  const most = Math.min(bytes.length, i + 65536);
  while (i < most) { const f = frame(i); if (f && frame(i + f.size)) break; i++; }
  // The first frame often holds notes about the file instead of sound.
  const first = frame(i);
  if (!first) return null;
  const notes = String.fromCharCode(...bytes.subarray(i, i + 64));
  if (/Xing|Info/.test(notes)) i += first.size;
  let time = 0, start = -1;
  for (let f = frame(i); f; f = frame(i)) {
    if (start < 0 && time >= from) start = i;
    if (time >= to) return bytes.slice(start, i) as Uint8Array<ArrayBuffer>;
    i += f.size;
    time += f.length;
  }
  return null;
}
