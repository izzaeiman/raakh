import { aspectOf, BURN_FRAGMENT, burnField } from "./burn";
import { Shader } from "./gl";
import { world } from "./world";

type Frame = { time: number; burn: number; /** 0: smouldering at its resting spots, 1: lit at one corner */ lit: number; flame: number; light: number; fade: number };

/** Room around the sheet for flames and glow, as shares of its size. */
export const MARGIN = { x: 0.08, top: 0.18, bottom: 0.06 } as const;

/** Draws one burning sheet of paper into a canvas that is larger than the sheet. */
export class SheetFire {
  private aspect: [number, number] = [1, 1];
  private box = [0, 0, 1, 1];
  private last: Frame | null = null;
  private quality = 1;
  private size = [1, 1];

  static create(canvas: HTMLCanvasElement): SheetFire | null {
    const shader = Shader.create(canvas, BURN_FRAGMENT);
    return shader && new SheetFire(canvas, shader);
  }
  private constructor(private canvas: HTMLCanvasElement, private shader: Shader) {}

  paper(source: TexImageSource) { this.shader.image("uPaper", 1, source); }

  resize(w: number, h: number) {
    this.quality = world.quality;
    this.size = [w, h];
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6) * Math.max(world.quality, 0.8); // handwriting stays legible
    const W = w * (1 + MARGIN.x * 2), H = h * (1 + MARGIN.top + MARGIN.bottom);
    Object.assign(this.canvas.style, { width: `${W}px`, height: `${H}px`, left: `${-w * MARGIN.x}px`, top: `${-h * MARGIN.top}px` });
    this.canvas.width = Math.round(W * ratio);
    this.canvas.height = Math.round(H * ratio);
    this.aspect = aspectOf(w, h);
    this.box = [(w * MARGIN.x) / W, (h * MARGIN.bottom) / H, w / W, h / H];
  }

  draw(f: Frame) {
    this.last = f;
    if (this.quality !== world.quality) this.resize(this.size[0], this.size[1]);
    this.shader.set({ uSheet: this.box, uAspect: this.aspect, uTime: f.time, uBurn: f.burn, uLit: f.lit, uFlame: f.flame, uLight: f.light, uFade: f.fade });
    this.shader.draw();
  }

  /** A random point that is burning right now, in sheet coordinates from the top left. */
  spark(): { x: number; y: number } | null {
    const f = this.last;
    if (!f || f.flame < 0.05) return null;
    for (let i = 0; i < 24; i++) {
      const u = Math.random(), v = Math.random();
      if (Math.abs(burnField(u, v, this.aspect, f.lit) - f.burn) < 0.035) return { x: u, y: 1 - v };
    }
    return null;
  }

  dispose() { this.shader.dispose(); }
}
