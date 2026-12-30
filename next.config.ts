import { existsSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";
import { decision } from "./scripts/song.ts";
import { OPENING } from "./src/lib/players.ts";

// Raakh has no server. `next build` writes a plain static site to `out/`.
const hasExcerpt = existsSync(join(process.cwd(), "public", OPENING.file.slice(1)));
const config: NextConfig = {
  output: "export",
  reactStrictMode: true,
  // Its badge would sit on top of the cassette recorder.
  devIndicators: false,
  // Set RAAKH_BASE=/raakh when hosting under a sub-path such as GitHub Pages.
  basePath: process.env.RAAKH_BASE || undefined,
  env: {
    // Decided by scripts/song.ts. RAAKH_SONG=spotify builds a copy that carries no song file.
    // RAAKH_EMBEDS=off is for pages that block Spotify's player: the radio links to the playlist instead.
    NEXT_PUBLIC_EMBEDS: process.env.RAAKH_EMBEDS || "",
    NEXT_PUBLIC_SONG: process.env.RAAKH_SONG || (hasExcerpt ? "file" : decision().source),
    NEXT_PUBLIC_BASE: process.env.RAAKH_FILES || process.env.RAAKH_BASE || "",
  },
};

export default config;
