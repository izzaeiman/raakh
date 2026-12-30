import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { aspectOf, burnField } from "../src/lib/burn.ts";
import { faces, place, type Folds, type V3 } from "../src/lib/fold.ts";
import { asText, directionOf, emptyLetter, isBlank, mostlyUrdu, salutationOf, wrap } from "../src/lib/letter.ts";
import { decide } from "../scripts/song.ts";
import { excerpt } from "../src/lib/mp3.ts";
import { isTheSong, readTags } from "../src/lib/ownSong.ts";
import { FRAMINGS, framingFor, hang } from "../src/lib/photograph.ts";
import { project, through } from "../src/lib/plane.ts";
import { draft, drawer } from "../src/lib/storage.ts";
import { skyAt } from "../src/lib/world.ts";

const flat: Folds = { corners: 0, edges: 0, spine: 0, wings: 0 };
const dart: Folds = { corners: 1, edges: 1, spine: 1, wings: 1 };
const W = 100, H = 272;
const distance = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("the paper aeroplane", () => {
  const sheet = faces(W, H);
  it("covers the whole page exactly once", () => {
    const area = sheet.reduce((sum, f) => sum + Math.abs(f.flat.reduce((s, a, i) => { const b = f.flat[(i + 1) % f.flat.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2, 0);
    assert.ok(Math.abs(area - 2 * W * H) < 1);
  });
  it("lies flat before folding", () => {
    for (const f of sheet) for (const p of f.flat) assert.ok(distance(place(f, p, flat, W, H), [p[0], p[1], 0]) < 1e-6);
  });
  it("never stretches the paper", () => {
    for (const f of sheet) for (let i = 1; i < f.flat.length; i++) {
      const [a, b] = [f.flat[i - 1], f.flat[i]];
      assert.ok(Math.abs(distance(place(f, a, dart, W, H), place(f, b, dart, W, H)) - Math.hypot(a[0] - b[0], a[1] - b[1])) < 1e-6);
    }
  });
  it("folds toward the reader and ends narrower than the page", () => {
    const corner = sheet.find((f) => f.corner)!;
    assert.ok(place(corner, corner.flat[0], { ...flat, corners: 0.5 }, W, H)[2] >= 0);
    const widest = Math.max(...sheet.flatMap((f) => f.flat.map((p) => Math.abs(place(f, p, dart, W, H)[0]))));
    assert.ok(widest < W * 0.95);
  });
});

describe("letters", () => {
  it("know which way they run", () => {
    assert.equal(directionOf("ابو، آج پھر"), "rtl");
    assert.equal(directionOf("  123 Hello اردو"), "ltr");
    assert.equal(mostlyUrdu("میں ٹھیک ہوں"), true);
    assert.equal(mostlyUrdu("I said شکریہ and left the room quietly"), false);
  });
  it("wrap without losing a word", () => {
    const text = "one two three four five six seven";
    const lines = wrap(text, 12, (s) => s.length);
    assert.ok(lines.every((l) => l.length <= 12));
    assert.equal(lines.join(" "), text);
    assert.equal(wrap("abcdefghijkl", 5, (s) => s.length).join(""), "abcdefghijkl");
    assert.deepEqual(wrap("", 10, (s) => s.length), [""]);
  });
  it("download complete, and open as the brief asks", () => {
    const text = asText({ ...emptyLetter, prompt: "Someone I still miss.", body: "Line one\n\nLine two" });
    assert.match(text, /Dear, whoever needs to hear this\.\.\./);
    assert.match(text, /Someone I still miss\.\n\nLine one\n\nLine two/);
    assert.equal(salutationOf("younger"), "Dear younger me,");
    assert.equal(isBlank({ ...emptyLetter, body: " \n " }), true);
  });
});

describe("what this browser keeps", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) } });
  });
  it("saves, lists and truly deletes", () => {
    const a = drawer.add({ ...emptyLetter, body: "a" })!, b = drawer.add({ ...emptyLetter, body: "b" })!;
    assert.deepEqual(drawer.all().map((l) => l.body), ["b", "a"]);
    assert.deepEqual(drawer.remove(b.id).map((l) => l.id), [a.id]);
    drawer.remove(a.id);
    assert.equal(localStorage.getItem("raakh:drawer"), null);
  });
  it("says so when the browser refuses", () => {
    Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new Error("blocked"); } });
    assert.equal(draft.save(emptyLetter), false);
    assert.equal(drawer.add(emptyLetter), null);
    assert.deepEqual(drawer.all(), []);
  });
});

describe("fire and sky", () => {
  it("smoulders at one corner at rest, and leaves the rest alone", () => {
    const a = aspectOf(100, 130);
    assert.ok(burnField(0.98, 0.02, a, 0) < 0.18);
    for (const [u, v] of [[0.5, 0.5], [0.05, 0.95], [0.3, 0.7], [0.05, 0.4]]) assert.ok(burnField(u, v, a, 0) > 0.3, `${u},${v}`);
  });
  it("leaves nothing behind once it is done", () => {
    for (const lit of [0, 1]) for (let u = 0; u <= 1; u += 0.05) for (let v = 0; v <= 1; v += 0.05) assert.ok(burnField(u, v, aspectOf(100, lit ? 136 : 130), lit) < (lit ? 1.5 : 1.63), `${lit} ${u} ${v}`);
  });
  it("only ever gets lighter on the way to sunset", () => {
    let last = -1;
    for (let p = 0; p <= 1; p += 0.05) { const l = skyAt(p).mid.reduce((x, y) => x + y); assert.ok(l >= last); last = l; }
  });
});

describe("a song from the device", () => {
  const tag = (title: string, singer: string) => {
    const frame = (id: string, text: string) => { const body = [3, ...new TextEncoder().encode(text)]; return [...id].map((c) => c.charCodeAt(0)).concat([0, 0, 0, body.length, 0, 0], body); };
    const frames = [...frame("TIT2", title), ...frame("TPE1", singer)];
    return new Uint8Array([73, 68, 51, 4, 0, 0, 0, 0, frames.length >> 7, frames.length & 127, ...frames, 255, 251, 0, 0]);
  };
  it("is named from what is written in the file", async () => {
    assert.deepEqual(readTags(tag("راکھ", "Someone")), { title: "راکھ", singer: "Someone" });
    for (const title of ["Do Ghadi Baitho - Geet", "Do Ghari Betho", "do ghari baitho (geet)"]) assert.ok(await isTheSong(new Blob([tag(title, "Mohammed Rafi")])), title);
  });
  it("lets no other song into the cassette", async () => {
    for (const title of ["Do Dil", "Abhi Na Jao Chhod Kar", "Chaudhvin Ka Chand"]) assert.equal(await isTheSong(new Blob([tag(title, "Mohammed Rafi")]), async () => 211), false, title);
    assert.equal(await isTheSong(new Blob(["no title"]), async () => 211.4), true);
    assert.equal(await isTheSong(new Blob(["no title"]), async () => 180), false);
  });
});

describe("the opening song", () => {
  /** A made-up MP3: ID3 header, one frame of notes, then numbered silent frames. */
  const mp3 = (seconds: number) => {
    const frames = Math.ceil((seconds * 44100) / 1152), size = 417;
    const bytes = new Uint8Array(20 + (frames + 1) * size);
    bytes.set([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 10]);
    for (let n = 0; n <= frames; n++) bytes.set([0xff, 0xfb, 0x90, 0x44, n >> 8, n & 255], 20 + n * size);
    bytes.set([...new TextEncoder().encode("Info")], 20 + 36);
    return bytes;
  };
  it("lifts out exactly the part asked for, untouched", () => {
    const song = mp3(60), before = song.slice();
    const part = excerpt(song, 26, 50)!;
    assert.equal(part.length % 417, 0);
    assert.ok(Math.abs((part.length / 417) * (1152 / 44100) - 24) < 0.03);
    assert.ok(Math.abs((((part[4] << 8) | part[5]) - 1) * (1152 / 44100) - 26) < 0.03);
    assert.deepEqual(song, before);
  });
  it("refuses what it can't cut", () => {
    assert.equal(excerpt(mp3(40), 26, 50), null);
    assert.equal(excerpt(new TextEncoder().encode("not a song"), 0, 1), null);
  });

  const licence = { holder: "Saregama India Ltd", reference: "TEST-1", site: "example.com", until: "2027-12-31" };
  const base = { deploying: true, licence: {}, hasExcerpt: true, today: "2026-12-30" };
  it("plays on your own computer", () => {
    assert.equal(decide({ ...base, deploying: false }).source, "file");
    assert.equal(decide({ ...base, deploying: false, hasExcerpt: false }).source, "spotify");
  });
  it("is never published without permission", () => {
    assert.equal(decide(base).source, "spotify");
    assert.equal(decide({ ...base, licence: { ...licence, until: "2026-12-29" } }).source, "spotify");
  });
  it("is published with it", () => {
    const d = decide({ ...base, licence });
    assert.deepEqual([d.source, d.stop], ["file", undefined]);
  });
  it("stops a deployment that is only half set up", () => {
    assert.ok(decide({ ...base, licence: { ...licence, reference: " " } }).stop);
    assert.ok(decide({ ...base, licence: { ...licence, until: "soon" } }).stop);
    assert.ok(decide({ ...base, licence, hasExcerpt: false }).stop);
  });
});

describe("things laid in the photograph", () => {
  it("land exactly on the corners they were given", () => {
    const quad = [[120, 80], [410, 96], [398, 470], [84, 442]] as const;
    const m = project(300, 390, quad);
    ([[0, 0], [300, 0], [300, 390], [0, 390]] as const).forEach(([x, y], i) => {
      const p = through(m, x, y);
      assert.ok(Math.hypot(p[0] - quad[i][0], p[1] - quad[i][1]) < 1e-6);
    });
  });
  it("keep the letter and the keys on screen at every size", () => {
    for (const [w, h] of [[360, 640], [390, 844], [768, 1024], [820, 1180], [1024, 768], [1265, 586], [1440, 900], [1920, 1080]]) {
      const f = FRAMINGS[framingFor(w, h)], hung = hang(f, w, h);
      for (const [x, y] of [...hung.quad(f.paper), ...hung.quad(f.keys)]) assert.ok(x > -4 && x < w + 4 && y > 0 && y < h, `${w}x${h}: ${x.toFixed()},${y.toFixed()}`);
    }
  });
});
