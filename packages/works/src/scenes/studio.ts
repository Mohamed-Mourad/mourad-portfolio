/*
  Studio, "the conductor". The page is a glass panel in the dark, with rows of three cards and
  one empty dashed slot. Code lines draw out of the air beside his hand, then condense into a
  component card; it flies into the slot, the slot flashes coral, and the rows scroll on. The
  coral glow of the work travels with it and lights his face and chest. He stands in profile.
  Authored on a 12 s clock and played in 10 s through a time warp; key beat 4.9 s.
  Ported from the v7 prototype (scripts/mockups/the-works/v7/studio.js). Founder-approved 29 Nov 2026.
*/
import type { V2 } from "../camera";
import type { Painter, WorksScene } from "../band";
import { clamp, contour, dirOf, ease, easeOut, elbow, handShape, lerp, limbPath, litForm, mix2, seg, smooth, track } from "../figure";

const LOOP = 12;

// The page (a panel in the air, right of centre).
const PG = { x0: 2, x1: 164, y0: 48, y1: 196, bar: 12 };
const ROW = { top: 72, h: 42, gap: 9, m: 9, sg: 6 };
const SLOT_W = (PG.x1 - PG.x0 - 2 * ROW.m - 2 * ROW.sg) / 3;
const slotX = (i: number) => PG.x0 + ROW.m + i * (SLOT_W + ROW.sg);
const rowY = (k: number, scroll: number) => ROW.top + (ROW.h + ROW.gap) * (k - scroll);
const SLOT = { x: slotX(2), y: rowY(1, 0), w: SLOT_W, h: ROW.h }; // the slot this loop fills

// Code: six lines, indent and length in units; the first chunk of some lines is a keyword (accent).
const CODE: ReadonlyArray<readonly [indent: number, len: number, keyword: number]> = [
  [0, 26, 7],
  [6, 30, 0],
  [12, 20, 6],
  [12, 27, 0],
  [6, 15, 0],
  [0, 9, 0],
];
const CODE_AT: V2 = [-82, 78]; // top left of the code block, in the air
const LH = 8.6;

// Hand and elbow keys: [t, [hx, hy, ex, ey]]
type Q4 = readonly [number, number, number, number];
const NEAR = track<Q4>(
  [
    [0, [-104, 262, -108, 222]],
    [0.8, [-104, 262, -108, 222]],
    [1.5, [-60, 104, -78, 170]],
    [2.9, [-56, 132, -76, 184]],
    [3.4, [-30, 116, -66, 172]],
    [4.4, [-40, 118, -72, 168]],
    [4.95, [-40, 120, -72, 168]],
    [5.5, [-24, 124, -66, 151]],
    [6.6, [-28, 130, -68, 155]],
    [7.1, [-44, 168, -78, 186]],
    [7.8, [-104, 262, -108, 222]],
    [12, [-104, 262, -108, 222]],
  ],
  LOOP,
);
const FAR = track<Q4>(
  [
    [0, [-126, 266, -160, 222]],
    [2.6, [-126, 266, -160, 222]],
    [3.4, [-86, 132, -122, 196]],
    [4.4, [-72, 126, -114, 192]],
    [4.95, [-74, 128, -114, 192]],
    [5.8, [-126, 266, -160, 222]],
    [12, [-126, 266, -160, 222]],
  ],
  LOOP,
);
const NOD = track<number>([[0, 0], [1.2, 0.08], [4.4, 0.12], [6.4, 0.02], [8.6, 0.06], [12, 0]], LOOP);

/** Where the light is (the work in the air, then the page) and how strong it is, at scene time t. */
function lightAt(t: number): { p: V2; I: number } {
  const code = seg(t, 1.45, 2.8), born = seg(t, 3.9, 4.5), fly = ease(seg(t, 5.1, 6.25));
  const slot: V2 = [SLOT.x + SLOT.w / 2, SLOT.y + SLOT.h / 2];
  if (t < 3.6) return { p: [CODE_AT[0] + 22, CODE_AT[1] + 20], I: 0.25 + 0.6 * code };
  if (t < 5.1) return { p: [-48, 108], I: 0.85 + 0.15 * born };
  if (t < 6.4) {
    const p = mix2([-48, 108], slot, fly);
    p[1] -= Math.sin(fly * Math.PI) * 12;
    return { p, I: 1 - 0.3 * fly };
  }
  return { p: slot, I: 0.7 - 0.45 * seg(t, 6.6, 8.4) };
}

// The figure in profile, facing the work. Head 40 tall; proportions in head units.
const S_NEAR: V2 = [-124, 160], S_FAR: V2 = [-138, 158];
const UPPER = 54, FORE = 50;

function figure(g: Painter, t: number) {
  const b = g.breath * 0.9;
  const L = lightAt(t);
  const I = L.I;
  const opts = { hi: 0.95 * Math.max(I, 0.55) + 0.05, lo: 0.22, body: 0.62, R: 340, rimW: 3.5 };
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(0, -b);
  const light: V2 = [L.p[0], L.p[1] + b];
  const nod = NOD(t);
  {
    const k = FAR(t), h: V2 = [k[0], k[1]];
    const e = elbow(S_FAR, h, UPPER, FORE, 1);
    if (h[1] < 215 && h[0] > -110) litForm(g, (c) => limbPath(c, S_FAR, e, h, 17, 12, 8), [-110, 150], light, { ...opts, hi: opts.hi * 0.7 });
    const d = dirOf(e, h);
    if (h[1] < 215 && h[0] > -110) litForm(g, (c) => handShape(c, h, d, 18, 10), h, light, { ...opts, hi: opts.hi * 0.7, rimW: 3 });
  }
  const torso = (c: CanvasRenderingContext2D) =>
    contour(c, [
      [-139, 136], [-147, 150], [-152, 172], [-152, 204], [-149, 246],
      [-104, 246], [-104, 214], [-101, 190], [-103, 170], [-110, 155], [-117, 146],
    ]);
  litForm(g, torso, [-128, 190], light, opts);
  litForm(g, (c) => contour(c, [[-138, 120], [-121, 126], [-114, 148], [-140, 146]]), [-128, 136], light, opts);
  ctx.save();
  ctx.translate(-127, 112);
  ctx.rotate(nod * 0.9);
  ctx.translate(127, -112);
  const head = (c: CanvasRenderingContext2D) =>
    contour(c, [
      [-136, 89], [-121, 90], [-113, 97], [-111, 105], [-106.5, 112], [-110, 115], [-108.5, 119],
      [-110, 124], [-115, 129], [-125, 131], [-134, 126], [-142, 120], [-147, 108], [-145, 96],
    ]);
  litForm(g, head, [-128, 110], light, opts);
  ctx.restore();
  {
    const k = NEAR(t), h: V2 = [k[0], k[1]];
    const e = elbow(S_NEAR, h, UPPER, FORE, 1);
    g.stroke((c) => limbPath(c, S_NEAR, e, h, 19, 13, 9), 0, 3, seg(205 - h[1], 0, 40));
    litForm(g, (c) => limbPath(c, S_NEAR, e, h, 19, 13, 9), [(S_NEAR[0] + h[0]) / 2, (S_NEAR[1] + h[1]) / 2 + 10], light, { ...opts, body: 0.7 });
    const d = dirOf(e, h);
    const f: V2 = [Math.cos(Math.atan2(d[1], d[0]) - 0.25), Math.sin(Math.atan2(d[1], d[0]) - 0.25)];
    litForm(g, (c) => handShape(c, h, f, 20, 11), h, light, { ...opts, body: 0.75, rimW: 3 });
  }
  ctx.restore();
}

/** The glow of the work in the air (the accent, falling off). */
function glow(g: Painter, t: number) {
  const L = lightAt(t);
  if (t < 1.4 || t > 7.2) return;
  const a = clamp(L.I) * (t > 6.4 ? 1 - seg(t, 6.4, 7.2) : 1);
  g.fill((c) => c.arc(L.p[0], L.p[1], 60, 0, 7), { radial: [L.p[0], L.p[1], 60], stops: [[0, 0.5 * a, 0.9 * a], [1, 0, 0]], acc: 1 });
}

/** A filled slot: an image block over two text lines. */
function card(g: Painter, x: number, y: number, w: number, h: number, tone: number, acc = 0, alpha = 1) {
  g.rrect(x, y, w, h, 3, { tone: tone * 0.55, acc }, alpha);
  g.rrect(x + 4, y + 4, w - 8, h * 0.5, 2, { tone: tone, acc }, alpha);
  g.rrect(x + 4, y + h * 0.5 + 8, (w - 8) * 0.8, 3.2, 1.6, { tone: tone * 0.9, acc }, alpha);
  g.rrect(x + 4, y + h * 0.5 + 14.5, (w - 8) * 0.5, 3.2, 1.6, { tone: tone * 0.7, acc }, alpha);
}

function emptySlot(g: Painter, x: number, y: number, w: number, h: number, alpha = 1) {
  g.crisp(() => g.stroke((c) => c.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 3), 0.5, 1, alpha, [3, 3]));
}

function page(g: Painter, t: number, placed: boolean) {
  const scroll = ease(seg(t, 9.4, 10.8));
  // the panel's frame, top bar and window dots never change: baked once
  g.cached("frame", "", () => {
    g.crisp(() => {
      g.stroke((c) => c.roundRect(PG.x0 + 0.5, PG.y0 + 0.5, PG.x1 - PG.x0 - 1, PG.y1 - PG.y0 - 1, 4), 0.42, 1);
      g.fill((c) => c.rect(PG.x0 + 1, PG.y0 + PG.bar, PG.x1 - PG.x0 - 2, 1), 0.32);
    });
    for (let i = 0; i < 3; i++) g.fill((c) => c.arc(PG.x0 + 8 + i * 6, PG.y0 + 6, 1.7, 0, 7), 0.7);
    g.rrect(PG.x1 - 52, PG.y0 + 4.5, 44, 3, 1.5, 0.45);
  });
  // rows, clipped to the page's viewport; unchanged while the page is not scrolling
  g.cached("rows", `${scroll}:${placed}`, () => {
    g.ctx.save();
    g.ctx.beginPath();
    g.ctx.rect(PG.x0 + 1, PG.y0 + PG.bar + 2, PG.x1 - PG.x0 - 2, PG.y1 - PG.y0 - PG.bar - 4);
    g.ctx.clip();
    for (let k = -1; k <= 3; k++) {
      const y = rowY(k, scroll);
      for (let i = 0; i < 3; i++) {
        const x = slotX(i);
        const built = i < 2 || k < 1 || (k === 1 && placed);
        if (built) card(g, x, y, SLOT_W, ROW.h, 0.42);
        else emptySlot(g, x, y, SLOT_W, ROW.h);
      }
    }
    g.ctx.restore();
  });
}

function code(g: Painter, t: number) {
  // each line is drawn out of the air as the hand passes, then the block condenses
  const write = (i: number) => seg(t, 1.45 + i * 0.22, 1.85 + i * 0.22);
  const gone = seg(t, 3.5, 4.3);
  if (t < 1.4 || gone >= 1) return;
  const cx = CODE_AT[0] + 16, cy = CODE_AT[1] + LH * 2.5;
  CODE.forEach(([ind, len, kw], i) => {
    const k = easeOut(write(i));
    if (k <= 0) return;
    let x = CODE_AT[0] + ind, y = CODE_AT[1] + i * LH;
    // condense: everything pulls to the centre and shrinks
    const c = ease(gone);
    x = lerp(x, cx - len * 0.15, c);
    y = lerp(y, cy, c);
    const w = len * 1.2 * k * (1 - c * 0.7);
    const al = 1 - seg(gone, 0.6, 1);
    if (kw) {
      g.rrect(x, y, Math.min(w, kw), 3.3, 1.65, { tone: 1, acc: 1 }, al);
      if (w > kw + 2) g.rrect(x + kw + 2, y, w - kw - 2, 3.3, 1.65, 0.95, al);
    } else g.rrect(x, y, w, 3.3, 1.65, 0.95, al);
  });
}

function component(g: Painter, t: number) {
  const born = seg(t, 3.9, 4.5);
  if (born <= 0 || t > 6.6) return;
  const fly = ease(seg(t, 5.1, 6.25));
  const from: V2 = [-48, 108], to: V2 = [SLOT.x + SLOT.w / 2, SLOT.y + SLOT.h / 2];
  // an arc up and over into the slot
  const p = mix2(from, to, fly);
  p[1] -= Math.sin(fly * Math.PI) * 12;
  const s = lerp(0.6 + 0.55 * easeOut(born), 1, fly);
  const w = SLOT.w * s, h = SLOT.h * s;
  const acc = 1 - seg(t, 6.0, 6.5) * 0.6;
  card(g, p[0] - w / 2, p[1] - h / 2, w, h, 1, acc, easeOut(born));
}

/** The moment it lands: the slot's outline flashes in the accent. */
function landing(g: Painter, t: number) {
  const k = seg(t, 6.35, 7.6);
  if (k <= 0 || k >= 1) return;
  const a = 1 - smooth(k);
  g.crisp(() => g.stroke((c) => c.roundRect(SLOT.x - 3, SLOT.y - 3, SLOT.w + 6, SLOT.h + 6, 5), { tone: 1, acc: 1 }, 1.4, a));
}

// The choreography is authored on a 12 s clock; the loop plays it in 10 s, cutting the idle stretch.
const WARP: ReadonlyArray<readonly [number, number]> = [[0, 0.6], [7, 7.6], [8.4, 10.8], [10, 12.6]];
function warp(t: number): number {
  for (let i = 0; i + 1 < WARP.length; i++) {
    const [a, sa] = WARP[i]!, [b, sb] = WARP[i + 1]!;
    if (t <= b) return (sa + ((t - a) / (b - a)) * (sb - sa)) % 12;
  }
  return 0.6;
}

export const studio: WorksScene = {
  loop: 10,
  key: 4.9,
  draw(g, tt) {
    const t = warp(((tt % 10) + 10) % 10);
    g.breath = Math.sin((tt / 5) * Math.PI * 2);
    const placed = t >= 6.4 && t < 11.99;
    glow(g, t);
    page(g, t, placed);
    landing(g, t);
    code(g, t);
    component(g, t);
    figure(g, t);
  },
};
