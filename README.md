# Raakh راکھ

**The art of letting go.** Write a letter you will never send, choose a song, and let it go.

*Raakh* is Urdu for ashes. The site is one long scroll from a burning letter at night to a quiet sunset. Along the way you write to whoever needs to hear it, then burn the page, fold it into a paper plane, float it out to sea, or keep it in a drawer.

There are no accounts and no tracking, and letters never leave the browser. Raakh is an artistic space for reflection. It is not therapy and doesn't claim to be.

![The opening letter](docs/landing.jpg)

| Scrolling lets it burn | The writing desk |
|---|---|
| ![The letter burning on the table](docs/letter-burning.jpg) | ![The writing desk](docs/desk.jpg) |
| **Burn it away** | **Let the waters take it** |
| ![A letter burning](docs/burn.jpg) | ![A letter on the water](docs/water.jpg) |

![The last words](docs/sunset.jpg)

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```bash
npm install
# your song, on your own computer: public/audio/do-ghari-betho.mp3
npm run dev      # http://localhost:3000
npm test         # folding, letters, storage, fire
npm run build    # a static site in out/
```

## Put it online

**Vercel:** push the project to GitHub, private or public. In Vercel choose **Add New → Project**, import the repository, and press **Deploy**. Leave every setting as it is: `vercel.json` holds them, and there are no environment variables. Vercel's log says what it did with the opening song, on a line starting with `♪`.

**GitHub Pages:** build with the repository name as the base path, then publish `out/`:

```bash
RAAKH_BASE=/raakh npm run build
```

## How it works

- **One sky.** Every scene shares one WebGL sky (`src/lib/sky.ts`). Scrolling only moves a number from 0 (night) to 1 (sunset), and each scene names its stretch with `data-sky`. The rituals and side rooms move the same number, so nothing ever cuts.
- **One photograph.** The opening is a still life made for this project in three framings: wide, square and tall. `src/lib/photograph.ts` records where the letter, the cassette label and the recorder's keys sit in each one, and `src/lib/plane.ts` lays the live page onto those surfaces. The keys are ordinary buttons.
- **Real fire.** `src/lib/burn.ts` decides when each point of the paper burns. It catches at one corner and spreads unevenly, the way paper does. The opening letter and the burning ritual share it, so your own handwriting is what the fire takes. The embers use the same function in JavaScript, so they rise from the burning edge.
- **Real folds.** `src/lib/fold.ts` creases a flat sheet in 3D along the lines of a paper dart. The tests check that the paper covers the page exactly once and never stretches.
- **A real textarea.** The letter is an ordinary text field with the ink drawn beneath it, so dictation, spellcheck, selection and screen readers work. English and Urdu can share a page, each running in its own direction.
- **Slower devices** get fewer pixels automatically. Without WebGL the sky becomes a plain gradient and the paper fades instead of burning.
- **Calm mode** follows the system's reduced-motion setting, or "Keep things still" in the menu. Everything still works.

```
src/
├── app/            page, fonts, styles
├── components/     one file per scene, ritual or room
├── lib/            sky, fire, folding, letters, players, storage
└── state/          the letter, the open room, settings
scripts/song.ts     prepares the opening song and checks permission
public/textures/    opening photograph, desk, drawer, radio and papers
public/audio/       fire, rain and ocean loops
```

## Privacy

- A letter lives in page memory until you choose otherwise.
- "Keep a draft" and the memory drawer use this browser's `localStorage`. Both explain what that means and can be erased.
- Spotify is contacted only when you press Play on a cassette that uses it, scroll near the radio, or open the radio from its corner. It receives what any embed receives, never your writing.

## Music

### The cassette: one song

The cassette holds "Do Ghari Baitho" by Mohammed Rafi, and never anything else. It has nothing to do with the radio further down the page, except that the two never sound at once. Nothing sounds, and nobody is contacted, before someone presses Play.

| Where | What Play does |
|---|---|
| Your computer, with your MP3 in the project | plays 0:26 to 0:46 of your recording |
| The live site, without permission to publish it | plays the same recording through [Spotify's own player](https://open.spotify.com/track/13P4bNFTFzAuYUGKLspwd7), along the top of the recorder |
| The live site, in a browser where you put your copy in | plays 0:26 to 0:46 of your recording |
| The live site, with permission recorded | plays 0:26 to 0:46 of your recording for everyone |

**Your MP3** goes in `public/audio/do-ghari-betho.mp3`. `npm run dev` and `npm run build` copy the excerpt out of it without re-encoding. The original is only ever read: it is never changed, never published, and `.gitignore` keeps it off GitHub. To choose a different part, change `part` in `src/lib/players.ts`.

**On the live site**, press Eject and choose your MP3. The browser remembers it on that device and never uploads it. Eject again takes it out. The recorder checks the title, or the length if there is none, and lets no other song in.

**Through Spotify**, listeners signed in to Spotify usually hear the whole song, and others a short preview. Spotify gives other sites no volume or mute, so those keys stay blank.

### Permission

The recording and the song belong to other people, and even a short excerpt needs their permission on a public site. No country's rule sets a number of seconds that is free. `docs/licence-request.md` is a letter you can send. Once you have written permission for both the recording and the composition:

1. Fill in `song.licence.json`: `holder`, `reference`, `site` and `until` (a date like `2027-12-31`).
2. Delete the last line of `.gitignore`, which holds back the excerpt.
3. Commit both, with `public/audio/do-ghari-betho-excerpt.mp3`, and push.

If something is missing, the build stops and says what. After the `until` date, the next deployment goes back to Spotify.

### The radio: Mehfil e Gham

[Mehfil e Gham](https://open.spotify.com/playlist/7Kt75Ed5Nf4uDjuWYi50Xg), in [Spotify's official embed](https://developer.spotify.com/documentation/embeds) with its real tracks and controls. It never starts by itself. Spotify decides how much each visitor hears: usually full songs when they are signed in to Spotify in that browser, and short previews otherwise. Where Spotify's player is blocked, the radio links to the playlist instead of showing an empty window.

## Credits

Created by **Izza Eiman**, izzaeiman0@gmail.com.

The opening photograph, desk, drawer, radio parts, papers and ambient sounds were made for this project. Fonts are EB Garamond, Cormorant Garamond, Libre Baskerville, DM Sans, Noto Nastaliq Urdu, Homemade Apple, La Belle Aurore, Reenie Beanie and Special Elite, through [Fontsource](https://fontsource.org) under their open licences.
