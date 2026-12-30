import { loadImage } from "./gl";
import { directionOf, handOf, isUrdu, mostlyUrdu, paperOf, paperSrc, salutationOf, SHEET, wrap, type Letter } from "./letter";

type Options = {
  /** output pixels per sheet pixel */
  scale?: number;
  /** when set, the page keeps this height/width ratio and the writing shrinks to fit it */
  ratio?: number;
};

/** Draws the finished letter. Previews, downloads and every ritual use this one page. */
export async function drawLetter(letter: Letter, { scale = 2, ratio }: Options = {}): Promise<HTMLCanvasElement> {
  const paper = paperOf(letter.paper);
  const hand = handOf(letter.hand);
  const text = `${letter.prompt}\n${letter.body}`;
  const [sheet] = await Promise.all([
    loadImage(paperSrc(letter.paper)).catch(() => null),
    document.fonts.load(`${hand.size}px "${hand.family}"`),
    isUrdu(text) ? document.fonts.load(`${SHEET.urduSize}px "Noto Nastaliq Urdu"`, "اردو") : null,
  ]);

  const canvas = document.createElement("canvas");
  const c = canvas.getContext("2d")!;
  const width = SHEET.width;
  type Line = { text: string; dir: "rtl" | "ltr"; soft?: boolean };

  const layout = (k: number) => {
    const urdu = mostlyUrdu(letter.body);
    const line = (urdu ? SHEET.urduLine : SHEET.line) * k;
    const pad = ratio ? Math.max(40, SHEET.pad * Math.min(1, k + 0.2)) : SHEET.pad;
    const font = (dir: "rtl" | "ltr", s: string) =>
      dir === "rtl" || isUrdu(s) ? `${SHEET.urduSize * k}px "Noto Nastaliq Urdu", "${hand.family}"` : `${hand.size * k}px "${hand.family}", "Noto Nastaliq Urdu"`;
    const lines: Line[] = [];
    const add = (s: string, soft?: boolean) => {
      for (const paragraph of s.split("\n")) {
        const dir = directionOf(paragraph);
        c.font = font(dir, paragraph);
        for (const l of wrap(paragraph, width - pad * 2, (x) => c.measureText(x).width)) lines.push({ text: l, dir, soft });
      }
    };
    add(salutationOf(letter.recipient));
    lines.push({ text: "", dir: "ltr" });
    if (letter.prompt) { add(letter.prompt, true); lines.push({ text: "", dir: "ltr" }); }
    add(letter.body);
    return { lines, line, pad, font, height: SHEET.top + lines.length * line + pad };
  };

  let k = 1;
  let page = layout(k);
  let height = Math.max(page.height, width * 1.36);
  if (ratio) {
    height = width * ratio;
    while (page.height > height && k > 0.34) page = layout((k *= 0.93));
  }
  // Very long letters still fit inside the largest canvas phones allow.
  const s = Math.min(scale, 14000 / height, Math.sqrt(16e6 / (width * height)));
  canvas.width = Math.round(width * s);
  canvas.height = Math.round(height * s);
  c.scale(s, s);

  c.fillStyle = paper.base;
  c.fillRect(0, 0, width, height);
  if (sheet) {
    // Repeat the sheet, flipped each time, so a long letter never looks stretched.
    const tile = (width * sheet.height) / sheet.width;
    const tiles = Math.max(1, Math.round(height / tile));
    const step = height / tiles;
    for (let i = 0; i < tiles; i++) {
      c.save();
      c.translate(0, i * step + (i % 2 ? step : 0));
      c.scale(1, i % 2 ? -1 : 1);
      c.drawImage(sheet, 0, 0, width, step + 0.5);
      c.restore();
    }
  }
  if (letter.paper === "letterpad") {
    c.strokeStyle = "rgba(99,60,45,.24)";
    c.lineWidth = 1;
    for (let y = SHEET.top + page.line * 0.78; y < height - 30; y += page.line) { c.beginPath(); c.moveTo(24, y); c.lineTo(width - 24, y); c.stroke(); }
    c.strokeStyle = "rgba(163,72,46,.35)";
    c.beginPath(); c.moveTo(page.pad - 14, 18); c.lineTo(page.pad - 14, height - 18); c.stroke();
  }

  c.textBaseline = "alphabetic";
  page.lines.forEach((l, i) => {
    const y = SHEET.top + i * page.line + page.line * 0.7;
    if (y > height - 18) return;
    c.font = page.font(l.dir, l.text);
    c.fillStyle = l.soft ? paper.soft : paper.ink;
    c.direction = l.dir;
    c.textAlign = l.dir === "rtl" ? "right" : "left";
    c.fillText(l.text, l.dir === "rtl" ? width - page.pad : page.pad, y);
  });
  return canvas;
}

export async function download(name: string, content: Blob) {
  const url = URL.createObjectURL(content);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function downloadImage(letter: Letter) {
  const canvas = await drawLetter(letter, { scale: 2 });
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("The picture could not be made.");
  await download("raakh-letter.png", blob);
}
