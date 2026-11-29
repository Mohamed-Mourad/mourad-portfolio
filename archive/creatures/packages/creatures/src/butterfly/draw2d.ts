/*
  The clearing's two 2D layers, ported from the prototype's annotate():
  - behind the engraving: the forest's trunks in fine vertical lines and the light falling
    through the canopy;
  - over it: the motes, the butterfly's legs, proboscis and antennae, your fingertip and light,
    the flower you point at, and the readouts (stage: labels, caption, rows; card: the state).
  Card mode (06, section 1): the backdrop is opaque (it starts from the card's ground), the
  trunks rise past the card's top into the canopy, a far row of trunks closes the gaps, and the
  trunks, shafts and motes fade into the canopy's shade with height (world z), so the world under
  the card's text is dark by its own light.
*/
import type { TextCaps } from "../engine/lines";
import { M4, clamp, lerp, sstep, v3, type Mat4, type Vec3 } from "../engine/math";
import { ANATOMY } from "./anatomy";
import type { Butterfly } from "./sim";
import { BS, LIFT, bez2, type Flower, type World } from "./world";

type P2 = (p: readonly number[]) => Vec3;

/** The prototype's trunks: x, depth, radius, stripe alpha. */
const TRUNKS = [[0.7, 4.4, 0.2, 0.09], [1.3, 3.7, 0.26, 0.13], [-1.6, 3.5, 0.22, 0.13], [3.4, 3.3, 0.22, 0.12], [-2.9, 2.6, 0.34, 0.2], [-0.2, 2.9, 0.42, 0.18], [2.4, 2.7, 0.36, 0.19]] as const;
/** Card: trunks rise to here (world z), past the top of the tallest card at every camera extreme. */
const TRUNK_TOP = 12;
/** Card: the deep forest closes at this depth; its shaded floor and far wall carry faint stripes. */
const FAR_Y = 8;
const FAR_FLOOR = 0.07;
const FAR_WALL = 0.11;
/** Card: light shafts start this high in the canopy (the prototype's start at 3.6, above the band). */
const SHAFT_TOP = 7;
/**
 * Card: the forest's trees, as dark silhouettes against the engraved mist (06, after founder review:
 * bright striped trunks read like the hero's columns of light). Darker than the air behind them,
 * never lighter; shapes the light cannot have: a flared foot, a lean, a fork, a branch stub.
 * x, depth y, radius, opacity (the far ones fade into the mist), fork height, lean per unit height,
 * stub height and side.
 */
const TREES: ReadonlyArray<readonly [number, number, number, number, number, number, number, number]> = [
  [-0.3, 4.9, 0.24, 0.55, 4.3, 0.05, 2.6, 1],
  [3.6, 4.3, 0.26, 0.7, 3.9, -0.06, 2.2, -1],
  [1.9, 3.1, 0.3, 0.9, 3.6, -0.07, 2.3, -1],
  [-2.3, 2.5, 0.36, 1, 3.3, 0.09, 1.9, 1],
];
/** The silhouettes' faint horizontal hatch (engraved shade, across the light's direction), ink alpha. */
const HATCH = 0.022;

/** How much of the clearing's light is left at height z under the canopy, for the 2D layers (card). */
export const canopyShade = (z: number) => 0.6 * sstep(2.2, 5.5, z);

export type Ctx2D = CanvasRenderingContext2D;

export type BackdropArgs = {
  ctx: Ctx2D;
  dpr: number;
  P: P2;
  clock: number;
  card: boolean;
  groundRgb: string;
  inkRgb: string;
  /** Device-pixel x the stripe phase is measured from (the card's centre). */
  origin: number;
  /** Card: the text boxes and their luminance caps (device px, GL convention), as the lines pass gets them. */
  caps: TextCaps | null;
};

const srgb = (y: number) => (y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(y, 1 / 2.4) - 0.055);

/** A text box from the caps (device px, top-left origin) and how far outside it a device pixel is. */
export function capBoxes(caps: TextCaps | null, canvasH: number) {
  const out: Array<{ x0: number; y0: number; x1: number; y1: number; cap: number; soft: number }> = [];
  if (!caps) return out;
  for (let i = 0; i < caps.count; i++) {
    const b = caps.boxes;
    out.push({ x0: b[i * 4]!, y0: canvasH - b[i * 4 + 3]!, x1: b[i * 4 + 2]!, y1: canvasH - b[i * 4 + 1]!, cap: caps.caps[i]!, soft: caps.soft });
  }
  return out;
}

export class Backdrop {
  /** One tree, a dark silhouette (card): trunk from a flared foot, a fork into two limbs, a branch stub. */
  private tree(ob: Ctx2D, P: P2, d: number, t: (typeof TREES)[number], ground: (al: number) => string) {
    const [x, yy, r, al, fork, lean, stubZ, stubSide] = t;
    const cx = (z: number) => x + lean * z + 0.015 * z * z * Math.sign(lean);
    const half = (z: number) => r * (z < 0.45 ? 1 + 0.9 * (1 - z / 0.45) ** 2 : 1 - 0.3 * Math.min(1, z / fork));
    const zs = [0, 0.08, 0.18, 0.3, 0.45, 0.9, 1.6, 2.4, fork, fork + 0.35];
    const shapes: Array<Array<readonly number[]>> = [];
    // the trunk
    shapes.push([...zs.map((z) => [cx(z) - half(z), yy, z]), ...zs.slice().reverse().map((z) => [cx(z) + half(z), yy, z])]);
    // two limbs from the fork, up into the canopy (each well under the trunk's width)
    const fx = cx(fork), fw = half(fork);
    for (const [dir, k, spread] of [[-1, 0.5, 0.22], [1, 0.42, 0.3]] as const) {
      const lz = [fork, fork + 1, fork + 2.5, fork + 4.5, TRUNK_TOP];
      const lc = (z: number) => fx + dir * (fw * 0.45 + spread * (z - fork) * (1 - 0.02 * (z - fork)));
      const lw = (z: number) => fw * k * (1 - 0.35 * Math.min(1, (z - fork) / 6));
      shapes.push([...lz.map((z) => [lc(z) - lw(z), yy, z]), ...lz.slice().reverse().map((z) => [lc(z) + lw(z), yy, z])]);
    }
    // a broken branch stub
    const sx = cx(stubZ) + stubSide * half(stubZ) * 0.8;
    shapes.push([[sx, yy, stubZ - 0.09], [sx + stubSide * 0.42, yy, stubZ + 0.3], [sx + stubSide * 0.44, yy, stubZ + 0.36], [sx, yy, stubZ + 0.1]]);
    ob.save();
    ob.setTransform(1, 0, 0, 1, 0, 0);
    ob.scale(d, d);
    ob.beginPath();
    for (const sh of shapes) {
      sh.forEach((p, i) => { const q = P(p); if (i) ob.lineTo(q[0], q[1]); else ob.moveTo(q[0], q[1]); });
      ob.closePath();
    }
    // darker than the mist behind it (the far ones let a little of it through), then its engraved shade
    ob.globalAlpha = al;
    ob.fillStyle = ground(1);
    ob.fill("nonzero");
    if (this.hatch) {
      ob.globalAlpha = HATCH * (0.6 + 0.4 * al);
      ob.fillStyle = this.hatch;
      ob.fill("nonzero");
    }
    ob.restore();
  }

  private stripes: CanvasPattern | null = null;
  private hatch: CanvasPattern | null = null;
  private px = 0;

  draw(a: BackdropArgs) {
    const { ctx: ob, dpr: d, P, clock: ck, card } = a;
    ob.setTransform(1, 0, 0, 1, 0, 0);
    ob.globalAlpha = 1;
    // opaque: the world's darkest value is the card's ground
    ob.fillStyle = `rgb(${a.groundRgb})`;
    ob.fillRect(0, 0, ob.canvas.width, ob.canvas.height);
    ob.setTransform(d, 0, 0, d, 0, 0);
    ob.lineCap = "round";
    ob.lineJoin = "round";
    const px = Math.max(2, Math.round(3 * d));
    if (!this.stripes || this.px !== px) {
      const c = document.createElement("canvas");
      c.width = px;
      c.height = 4;
      const x = c.getContext("2d");
      if (!x) return;
      x.fillStyle = `rgb(${a.inkRgb})`;
      x.fillRect(0, 0, Math.max(1, Math.round(d)), 4);
      this.stripes = ob.createPattern(c, "repeat");
      const hc = document.createElement("canvas");
      hc.width = 4;
      hc.height = px;
      const hx = hc.getContext("2d");
      if (hx) { hx.fillStyle = `rgb(${a.inkRgb})`; hx.fillRect(0, 0, 4, Math.max(1, Math.round(d))); }
      this.hatch = ob.createPattern(hc, "repeat");
      this.px = px;
    }
    const stripes = this.stripes;
    if (!stripes) return;
    // the pattern is drawn under scale(dpr): anchor a stripe at the device-pixel origin
    stripes.setTransform(new DOMMatrix().translate((Math.round(a.origin) / d) % px, 0));
    const ground = (al: number) => `rgba(${a.groundRgb},${al})`;
    const trunk = (x: number, yy: number, r: number, al: number) => {
      const lean = 0.06 * Math.sin(x * 3);
      // left edge up, right edge down: the prototype's six points (stage)
      const rows: Array<readonly [number, number, number]> = [[0, 1.35, 0], [0.35, 1, 0], [4.6, 0.8, 1]];
      const left = rows.map(([z, k, l]) => P([x - r * k + lean * l, yy, z]));
      const right = rows.map(([z, k, l]) => P([x + r * k + lean * l, yy, z])).reverse();
      const q = [...left, ...right];
      ob.save();
      ob.setTransform(1, 0, 0, 1, 0, 0);
      ob.scale(d, d);
      const outline = () => { ob.beginPath(); q.forEach((p, i) => (i ? ob.lineTo(p[0], p[1]) : ob.moveTo(p[0], p[1]))); ob.closePath(); };
      ob.globalAlpha = al;
      ob.fillStyle = stripes;
      outline();
      ob.fill();
      // the shaded side of the trunk
      const mid = rows.map(([z, , l]) => P([x + r * 0.1 + lean * l, yy, z]));
      ob.globalAlpha = 0.55;
      ob.fillStyle = ground(1);
      ob.beginPath();
      mid.forEach((p, i) => (i ? ob.lineTo(p[0], p[1]) : ob.moveTo(p[0], p[1])));
      for (const p of right) ob.lineTo(p[0], p[1]);
      ob.closePath();
      ob.fill();
      ob.restore();
    };
    if (card) {
      // the deep forest behind it all: its shaded floor (from the clearing's far edge back) and a far
      // wall of trunks too distant to tell apart, fading into the canopy like the near ones, so no part
      // of the card above the sward is ever without the engraving
      const quad = (pts: Vec3[], al: number, shadeY?: number) => {
        const q = pts.map(P);
        ob.save();
        ob.setTransform(1, 0, 0, 1, 0, 0);
        ob.scale(d, d);
        const outline = () => { ob.beginPath(); q.forEach((p, i) => (i ? ob.lineTo(p[0], p[1]) : ob.moveTo(p[0], p[1]))); ob.closePath(); };
        ob.globalAlpha = al;
        ob.fillStyle = stripes;
        outline();
        ob.fill();
        if (shadeY !== undefined) {
          const y0 = P([0, shadeY, 2.2])[1], y1 = P([0, shadeY, 5.5])[1];
          if (Math.abs(y1 - y0) > 0.5) {
            const g = ob.createLinearGradient(0, y0, 0, y1);
            g.addColorStop(0, ground(0));
            g.addColorStop(1, ground(canopyShade(5.5)));
            ob.globalAlpha = 1;
            ob.fillStyle = g;
            outline();
            ob.fill();
          }
        }
        ob.restore();
      };
      quad([[-40, 1.0, 0], [40, 1.0, 0], [40, FAR_Y, 0], [-40, FAR_Y, 0]], FAR_FLOOR);
      quad([[-40, FAR_Y, 0], [40, FAR_Y, 0], [40, FAR_Y, TRUNK_TOP], [-40, FAR_Y, TRUNK_TOP]], FAR_WALL, FAR_Y);
      for (const t of TREES) this.tree(ob, P, d, t, ground);
    } else for (const [x, yy, r, al] of TRUNKS) trunk(x, yy, r, al);
    // light falling through the canopy
    for (let i = 0; i < 3; i++) {
      const x0 = -1.7 + i * 1.9 + 0.12 * Math.sin(ck * 0.2 + i * 2), wd = 0.28 + 0.08 * Math.sin(ck * 0.27 + i), sk = 0.9;
      const al = 0.06 + 0.02 * Math.sin(ck * 0.4 + i);
      const A = P([x0 - wd, 1.4, 3.6]), Bb = P([x0 + wd, 1.4, 3.6]), C = P([x0 + wd + sk, 0.0, 0]), E = P([x0 - wd + sk * 0.8, 0.0, 0]);
      let g: CanvasGradient;
      ob.beginPath();
      if (card) {
        // carried up the same slant to SHAFT_TOP, fading into the canopy above where the prototype's began
        const k = SHAFT_TOP - 3.6;
        const At = P([x0 - wd - (k * sk * 0.8) / 3.6, 1.4 + (k * 1.4) / 3.6, SHAFT_TOP]), Bt = P([x0 + wd - (k * sk) / 3.6, 1.4 + (k * 1.4) / 3.6, SHAFT_TOP]);
        g = ob.createLinearGradient(0, At[1], 0, C[1]);
        // the prototype's ramp (brightest where it began, at 3.6, clear at the floor), dimmed by the canopy with height
        const span = C[1] - At[1] || 1;
        for (const z of [SHAFT_TOP, 5.5, 4.5, 3.6, 3.0, 2.4, 1.6, 0.8, 0]) {
          const yz = P([x0 + wd - ((z - 3.6) * sk) / 3.6, 1.4 + ((z - 3.6) * 1.4) / 3.6, z])[1];
          const base = z >= 3.6 ? (SHAFT_TOP - z) / (SHAFT_TOP - 3.6) : z / 3.6;
          const c = z >= 3.6 ? "255,190,150" : `255,${Math.round(lerp(170, 190, z / 3.6))},${Math.round(lerp(130, 150, z / 3.6))}`;
          g.addColorStop(clamp((yz - At[1]) / span, 0, 1), `rgba(${c},${al * base * (1 - canopyShade(z))})`);
        }
        ob.moveTo(At[0], At[1]); ob.lineTo(Bt[0], Bt[1]); ob.lineTo(Bb[0], Bb[1]); ob.lineTo(C[0], C[1]); ob.lineTo(E[0], E[1]); ob.lineTo(A[0], A[1]);
      } else {
        g = ob.createLinearGradient(0, A[1], 0, C[1]);
        g.addColorStop(0, `rgba(255,190,150,${al})`);
        g.addColorStop(1, "rgba(255,170,130,0)");
        ob.moveTo(A[0], A[1]); ob.lineTo(Bb[0], Bb[1]); ob.lineTo(C[0], C[1]); ob.lineTo(E[0], E[1]);
      }
      ob.closePath();
      ob.fillStyle = g;
      ob.fill();
    }
    // Under the card's text, the backdrop never outshines the text's cap (06, section 1): the lines
    // pass limits the engraving there; this is the same ceiling for the 2D layer, per channel, with
    // the same soft edge, so it only touches the few pixels (stripe under a shaft) that would exceed it.
    const boxes = capBoxes(a.caps, ob.canvas.height);
    if (boxes.length) {
      ob.save();
      ob.setTransform(1, 0, 0, 1, 0, 0);
      ob.globalAlpha = 1;
      ob.globalCompositeOperation = "darken";
      const N = 4;
      for (const b of boxes)
        for (let j = N - 1; j >= 0; j--) {
          const e = (b.soft * j) / N, cap = b.cap + (1 - b.cap) * (j / N) * (j / N), v = Math.round(clamp(srgb(cap), 0, 1) * 255);
          ob.fillStyle = `rgb(${v},${v},${v})`;
          ob.fillRect(b.x0 - e, b.y0 - e, b.x1 - b.x0 + 2 * e, b.y1 - b.y0 + 2 * e);
        }
      ob.restore();
    }
  }
}

export type Mote = readonly [number, number, number, number, number];

export type OverlayArgs = {
  ctx: Ctx2D;
  w: number;
  h: number;
  dpr: number;
  P: P2;
  VP: Mat4;
  S: number;
  cam: Vec3;
  b: Butterfly;
  world: World;
  clock: number;
  reduced: boolean;
  card: boolean;
  motes: readonly Mote[];
  finger: Vec3 | null;
  /** Card: the sun glyph at the pointer itself (canvas px), wherever it is over the card; null = at the fingertip (stage). */
  glyph: { x: number; y: number } | null;
  lightAmt: number;
  still: number;
  pointed: Flower | null;
  pointHeld: number;
  pointer: { x: number; y: number } | null;
  sunPresent: boolean;
  bodyScreen: Vec3;
  inkRgb: string;
  accentRgb: string;
  serif: string;
  mono: string;
  /** Card: the state readout's alpha (0 hides it) and its inset from the canvas's right and bottom. */
  readout: number;
  inset: number;
  /** Stage: the anatomy labels' fade, one per entry (kept by the specimen). */
  labels: number[];
  labelK: number;
  caps: TextCaps | null;
};

export function drawOverlay(a: OverlayArgs) {
  const { ctx: o, w, h, dpr: d, P, S, b, world: W, clock: ck } = a;
  o.setTransform(d, 0, 0, d, 0, 0);
  o.clearRect(0, 0, w, h);
  o.globalAlpha = 1;
  o.lineCap = "round";
  o.lineJoin = "round";
  const ink = (al: number) => `rgba(${a.inkRgb},${al})`, coral = (al: number) => `rgba(${a.accentRgb},${al})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${a.mono}`;
  // motes in the light, fading into the canopy's shade with height (card), and out under the darkest text
  const boxes = capBoxes(a.caps, o.canvas.height);
  for (const [mx, my, mz, ph, s] of a.motes) {
    const z = (mz + ck * 0.03 * s) % 2.4, q = P([mx + 0.1 * Math.sin(ck * 0.3 * s + ph), my, z]);
    let al = (0.08 + 0.2 * s * Math.sin((Math.PI * z) / 2.4)) * (a.card ? 1 - canopyShade(z) : 1);
    for (const b of boxes) {
      const X = q[0] * d, Y = q[1] * d, e = Math.max(b.x0 - X, X - b.x1, b.y0 - Y, Y - b.y1), k = 1 - sstep(0, b.soft, e);
      if (k > 0) al = lerp(al, Math.min(al, b.cap < 0.1 ? 0 : b.cap < 0.2 ? 0.1 : 1), k);
    }
    if (al < 0.005) continue;
    o.fillStyle = `rgba(255,214,180,${al})`;
    o.beginPath();
    o.arc(q[0], q[1], 0.6 + s * 0.8, 0, 7);
    o.fill();
  }
  const B = b.bodyMatrix(), Bi = M4.inv(B), toL = (p: readonly number[]): Vec3 => M4.apply3(Bi, p), camL = toL(a.cam);
  // a 3D polyline, skipping the stretches hidden behind a wing or the body
  const strokeSeen = (pts: readonly Vec3[], alpha: number, lw: number) => {
    o.strokeStyle = ink(alpha);
    o.lineWidth = lw;
    o.beginPath();
    let pen = false, last: Vec3 | null = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i]!, c = pts[i + 1]!, mid = [(p[0] + c[0]) / 2, (p[1] + c[1]) / 2, (p[2] + c[2]) / 2];
      if (b.occluded(camL, toL(mid))) { pen = false; continue; }
      const A = P(p), C = P(c);
      if (!pen) { o.moveTo(A[0], A[1]); pen = true; }
      o.lineTo(C[0], C[1]);
      last = C;
    }
    o.stroke();
    o.lineWidth = 1;
    return last;
  };
  const seg = (p: Vec3, c: Vec3, n: number) => Array.from({ length: n + 1 }, (_, i): Vec3 => [lerp(p[0], c[0], i / n), lerp(p[1], c[1], i / n), lerp(p[2], c[2], i / n)]);
  // legs, perched only, standing on whatever it stands on
  if (!b.flying) {
    const fz = b.pos[2] - LIFT, Fm = M4.mul(M4.T(b.pos[0], b.pos[1], fz), M4.mul(M4.rz(b.yaw.x), new Float32Array([BS, 0, 0, 0, 0, BS, 0, 0, 0, 0, BS, 0, 0, 0, 0, 1])));
    for (const side of [-1, 1])
      for (const [yh, fy] of [[0.06, 0.12], [0.03, 0.02], [0.0, -0.08]] as const) {
        const hip = M4.apply3(B, [side * 0.012, yh, 0.012]), foot = M4.apply3(Fm, [side * 0.1, fy, 0]);
        const knee: Vec3 = [lerp(hip[0], foot[0], 0.55), lerp(hip[1], foot[1], 0.5), Math.max(hip[2], fz + 0.03) + 0.015];
        strokeSeen([...seg(hip, knee, 5), ...seg(knee, foot, 5).slice(1)], 0.3, 0.8);
      }
  }
  // the proboscis: coiled under the head, uncoiling into the flower while it feeds
  const tg = b.tongue.x;
  if (tg > 0.03 && !b.flying && b.perch.kind === "flower" && b.perch.ref) {
    const head = M4.apply3(B, [0, 0.14, 0.012]), tip = b.perch.ref.surfaceAt(W.t);
    const ctrl = v3.add(v3.lerp(head, tip, 0.5), [0, 0, 0.05]), n = 16, k = Math.max(2, Math.round(n * tg));
    const pts = Array.from({ length: k }, (_, i) => bez2(head, ctrl, tip, i / (n - 1)));
    strokeSeen(pts, 0.65, 0.9);
  }
  // antennae
  const sway = a.reduced ? 0 : Math.sin(b.t * 1.1) * 0.015;
  for (const side of [-1, 1]) {
    const sp = 0.08 + b.ant.x * 0.1;
    const q0: Vec3 = [side * 0.01, 0.135, 0.046], q1: Vec3 = [side * (0.025 + sp * 0.35), 0.24, 0.1], q2: Vec3 = [side * (0.03 + sp + sway * side), 0.34, 0.14 + b.ant.x * 0.04];
    const pts = Array.from({ length: 13 }, (_, i) => { const s = i / 12, m = 1 - s; return M4.apply3(B, [0, 1, 2].map((k) => m * m * q0[k]! + 2 * m * s * q1[k]! + s * s * q2[k]!)); });
    const tip = strokeSeen(pts, 0.75, 1);
    if (tip && !b.occluded(camL, q2)) { o.fillStyle = ink(0.9); o.beginPath(); o.arc(tip[0], tip[1], Math.max(1.2, S * 0.005), 0, 7); o.fill(); }
  }
  // your fingertip and your light
  const finger = a.finger;
  if ((a.glyph || finger) && a.lightAmt > 0.05) {
    const q: readonly [number, number] = a.glyph ? [a.glyph.x, a.glyph.y] : [P(finger!)[0], P(finger!)[1]], on = b.perch.kind === "finger";
    o.strokeStyle = ink(on ? 0.85 : 0.55);
    o.lineWidth = 1;
    o.beginPath(); o.arc(q[0], q[1], on ? 9 : 6, 0, 7); o.stroke();
    for (let i = 0; i < 8; i++) { const an = (i * Math.PI) / 4 + ck * 0.3; o.beginPath(); o.moveTo(q[0] + Math.cos(an) * 10, q[1] + Math.sin(an) * 10); o.lineTo(q[0] + Math.cos(an) * 13, q[1] + Math.sin(an) * 13); o.stroke(); }
    if (a.still > 0.2 && !on && !a.reduced) { const k = clamp(a.still / 1.2, 0, 1); o.strokeStyle = coral(0.7); o.beginPath(); o.arc(q[0], q[1], 17, -Math.PI / 2, -Math.PI / 2 + k * 6.283); o.stroke(); }
  }
  const pf = a.pointed;
  if (pf) {
    const q = P(pf.surfaceAt(W.t)), k = clamp(a.pointHeld / 0.6, 0, 1);
    o.strokeStyle = coral(0.35 + 0.5 * k);
    o.setLineDash([2, 4]);
    o.beginPath(); o.arc(q[0], q[1], 0.42 * pf.r * S + 6, 0, 7); o.stroke();
    o.setLineDash([]);
  }
  if (a.card) {
    if (a.readout >= 0.01) { o.fillStyle = ink(a.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(b.state, w - a.inset, h - a.inset); o.textAlign = "left"; }
    return;
  }
  // labels where you look: the butterfly's anatomy, and the flowers
  const wpts = ANATOMY.map((an) => (an.part === "body" ? M4.apply(B, an.p) : b.wingPoint(an.part, an.u, an.v, 1, B))), pts = wpts.map(P);
  const seen = wpts.map((q, i) => ANATOMY[i]!.part === "body" || !b.occluded(camL, toL(q), false));
  const ptr = a.pointer;
  const near = pts.map((p, i): [number, number] => [i, ptr && a.sunPresent && !b.flying && seen[i] ? Math.hypot(p[0] - ptr.x, p[1] - ptr.y) : 1e9]).sort((x, y) => x[1] - y[1]);
  const show = new Set(near.filter(([, dd]) => dd < 0.32 * S).slice(0, 3).map(([i]) => i));
  const bs = a.bodyScreen, placed: { l: number[]; r: number[] } = { l: [], r: [] };
  pts.map((_, i) => i).sort((x, y) => pts[x]![1] - pts[y]![1]).forEach((i) => {
    const p = pts[i]!;
    a.labels[i] = lerp(a.labels[i]!, show.has(i) ? 1 : 0, a.labelK);
    const al = a.labels[i]!;
    if (al < 0.01) return;
    const dir = v3.norm([p[0] - bs[0], p[1] - bs[1], 0]), ex = p[0] + dir[0] * 40, right = dir[0] >= 0;
    let ey = p[1] + dir[1] * 40;
    const col = placed[right ? "r" : "l"];
    for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34;
    col.push(ey);
    const lx = ex + (right ? 24 : -24);
    o.globalAlpha = al;
    o.strokeStyle = ink(0.55);
    o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
    o.fillStyle = ink(0.95);
    o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill();
    o.textAlign = right ? "left" : "right";
    o.font = `italic 400 17px ${a.serif}`;
    o.fillText(ANATOMY[i]!.name, lx + (right ? 6 : -6), ey + 5);
    o.fillStyle = ink(0.45);
    o.font = mono(9.5);
    o.fillText(`01.${String(i + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
    o.textAlign = "left";
    o.globalAlpha = 1;
  });
  if (pf) {
    const q = P(pf.surfaceAt(W.t)), x = q[0] + 0.42 * pf.r * S + 14;
    o.fillStyle = ink(0.9); o.font = `italic 400 17px ${a.serif}`; o.fillText(pf.name, x, q[1] - 4);
    o.fillStyle = ink(0.5); o.font = mono(9.5); o.fillText(`NECTAR ${Math.round(pf.nectar * 100)}%`, x, q[1] + 12);
  }
  // caption and readouts
  o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${a.serif}`; o.fillText("Fig. 01, Lepidoptera lineata", 30, h - 46);
  o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MOURAD STUDIO · SPECIMEN 01 · CLEARING C-1" : "MOURAD STUDIO · SPECIMEN 01", 30, h - 26);
  const where = b.flying ? (b.perch.name ? `→ ${b.perch.name.toUpperCase()}` : "") : `ON ${b.perch.name.toUpperCase()}`;
  const rows: Array<[string, number, number]> = [[b.state, 0.88, 500], [where + (b.flying ? ` · FLAP ${b.freq.toFixed(1)} Hz` : ` · BODY ${b.temp.toFixed(1)} °C`), 0.55, 400], [`FLOWERS VISITED ${b.visits}`, 0.55, 400]];
  o.textAlign = "right";
  if (w >= 640) rows.forEach(([s, al, wt], i) => { o.fillStyle = ink(al); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
  else rows.slice(0, 2).forEach(([s, al, wt], i) => { o.fillStyle = ink(al); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
  o.textAlign = "left";
}
