/**
 * Prepares the opening song, and decides whether a build may carry it.
 *
 *   public/audio/do-ghari-betho.mp3          your original. Only ever read.
 *   public/audio/do-ghari-betho-excerpt.mp3  the part RAAKH plays, copied out of it unchanged
 *
 * The original is never published. The excerpt plays on your own computer, and a
 * deployed site carries it once song.licence.json records permission. Until then
 * the cassette plays the same recording through Spotify's own player.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { excerpt } from "../src/lib/mp3.ts";
import { OPENING } from "../src/lib/players.ts";

export type Licence = { holder?: string; reference?: string; site?: string; until?: string };
export type Decision = { source: "file" | "spotify"; note: string; stop?: boolean };

const isDate = (s?: string) => /^\d{4}-\d{2}-\d{2}$/.test(s ?? "") && !Number.isNaN(Date.parse(s!));

export function decide({ deploying, licence, hasExcerpt, today }: { deploying: boolean; licence: Licence; hasExcerpt: boolean; today: string }): Decision {
  if (!deploying) {
    return hasExcerpt
      ? { source: "file", note: "Playing your excerpt. This build is for your own computer: don't put its out/ folder online without permission." }
      : { source: "spotify", note: "Your MP3 isn't in the project, so the cassette plays the same recording through Spotify. To hear your own, save your MP3 as public/audio/do-ghari-betho.mp3 and start again." };
  }
  const waiting: Decision = { source: "spotify", note: "The cassette plays the same recording through Spotify. No file is published: the excerpt waits for permission in song.licence.json." };
  const given = [licence.holder, licence.reference, licence.site, licence.until].filter((v) => v?.trim());
  if (!given.length) return waiting;
  if (given.length < 4) return { ...waiting, stop: true, note: "song.licence.json is only partly filled in. Complete holder, reference, site and until, or empty all four." };
  if (!isDate(licence.until)) return { ...waiting, stop: true, note: 'song.licence.json: "until" must be a date like 2027-12-31.' };
  if (licence.until! < today) return { ...waiting, note: `Permission ended on ${licence.until}. ${waiting.note}` };
  if (!hasExcerpt) return { ...waiting, stop: true, note: "Permission is recorded, but public/audio/do-ghari-betho-excerpt.mp3 isn't in the repository. Remove its line from .gitignore and commit it." };
  return { source: "file", note: `Publishing the excerpt with permission ${licence.reference} from ${licence.holder}, until ${licence.until}.` };
}

const EXCERPT = OPENING.file.slice(1), ORIGINAL = EXCERPT.replace("-excerpt", "");
export function decision(root = process.cwd()): Decision {
  const at = join(root, "song.licence.json");
  return decide({
    deploying: process.env.VERCEL === "1" || process.env.RAAKH_DEPLOY === "1",
    licence: existsSync(at) ? (JSON.parse(readFileSync(at, "utf8")) as Licence) : {},
    hasExcerpt: existsSync(join(root, "public", EXCERPT)),
    today: new Date().toISOString().slice(0, 10),
  });
}

/** Copies the chosen part out of the original, when the original is here. */
function prepare() {
  const original = join("public", ORIGINAL), to = join("public", EXCERPT);
  if (!existsSync(original)) return;
  const part = excerpt(readFileSync(original), OPENING.part.from, OPENING.part.to);
  if (!part) { console.error(`\n✗ Opening song: ${original} isn't an MP3, or ends before ${OPENING.part.to} seconds.\n`); process.exit(1); }
  if (!existsSync(to) || !readFileSync(to).equals(part)) writeFileSync(to, part);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === "prepare") {
    prepare();
    const d = decision();
    if (d.stop) { console.error(`\n✗ Opening song: ${d.note}\n`); process.exit(1); }
  } else {
    // After `next build`. Only out/ is ever cleaned, never public/.
    const d = decision();
    const hasExcerpt = existsSync(join("public", EXCERPT));
    const useFile = process.env.RAAKH_SONG !== "spotify" && hasExcerpt;
    rmSync(join("out", ORIGINAL), { force: true });
    if (!useFile) rmSync(join("out", EXCERPT), { force: true });
    const note = useFile && d.source !== "file"
      ? "Publishing public/audio/do-ghari-betho-excerpt.mp3 as configured."
      : d.note;
    console.log(`\n♪ Opening song: ${note}\n`);
  }
}
