/*
  Robotics, "inspection light" (Concept). A long interior wall recedes from the left into the dark.
  A finishing robot works one panel, pass by pass; the lamp on its tool rakes the wall the way a
  plasterer checks a finish, so the rough plaster glitters in its light and the passes it has made
  go calm and even. In the foreground a person stands three-quarters to us, facing the robot, the
  tablet's glow on their face; they send it on, look up, and walk alongside as it drives to the
  next panel. 11 s loop, key beat 4.4 s: the camera tracks with them, so the loop meets itself one
  panel along, and the wheels turn exactly 1.5 times.

  Everything but the person is a real object in millimetres seen through one camera (../camera.ts).
  Ported from the v7 prototype (scripts/mockups/the-works/v7/robotics.js). Founder-approved 29 Nov 2026.

  The one change from the prototype is how the wall is painted, not what: the prototype filled
  each 40 mm plaster cell on its own, in every pass (about 13,000 fills a pass). Here the cells'
  projected corners are kept until the tracking moves them; the colour pass fills all cells of one
  8-bit tone as one path (the prototype rounded every tone to 8 bits too); the coverage and
  weight passes, where every cell is the same value, fill each panel once; the crisp pass, where
  the cells never drew, skips them; and cells outside the band are not drawn.
*/
import type { Backdrop, Paint, Painter, WorksScene } from "../band";
import { add, boxFaces, boxPts, camera, dot, elbow3, frame, len3, lerp3, path3, project, sub, type Box, type V2, type V3 } from "../camera";
import { clamp, contour, ease, handShape, lerp, limbPath, litForm, rimLight, seg, track } from "../figure";

const LOOP = 11;
const CAM = camera([900, 1400, 8200], [-100, 1150, 0], 560, 100);
const P = (p: V3) => project(CAM, p);

// The wall: a frame along it. WALL(s, y, d): s along the wall (away from us), y up, d out from it.
const WALL_A = (-50 * Math.PI) / 180;
const WALL = frame([-3000, 0, 5400], WALL_A);
const PANEL = 1200, WALL_H = 2600;
const WORKED = 3; // the panel this loop works
const ROWS = 8, Y_TOP = 1950, Y_BOT = 450, RH = (Y_TOP - Y_BOT) / ROWS;
const WORK = { t0: 1.3, row: 0.8 };
const DRIVE = { t0: 8.75, t1: 10.45 };
const S_ROBOT = (WORKED + 0.5) * PANEL; // the robot's place along the wall (fixed on screen)
const D_ROBOT = 800;

const drive = (t: number) => ease(seg(t, DRIVE.t0, DRIVE.t1));
/** Screen-fixed slot of a panel's start, given the tracking. */
const panelS = (k: number, t: number) => (k + drive(t)) * PANEL;

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** The trowel's target on the wall (s, y, row), or null when the arm is not working. */
function padAt(t: number): V3 | null {
  const k = (t - WORK.t0) / WORK.row;
  if (k < 0 || k >= ROWS) return null;
  const r = Math.floor(k), f = ease(k - r);
  const s0 = WORKED * PANEL + 190, s1 = (WORKED + 1) * PANEL - 190;
  return [r % 2 === 0 ? lerp(s0, s1, f) : lerp(s1, s0, f), Y_TOP - (r + 0.5) * RH, r];
}
const REST: V3 = [S_ROBOT - 700, 1150, 260]; // the tool at rest, in wall coords (s, y, d)
const START: V3 = [WORKED * PANEL + 190, Y_TOP - 0.5 * RH, 70];
const END: V3 = [WORKED * PANEL + 190, Y_TOP - (ROWS - 0.5) * RH, 70];
const DONE_T = WORK.t0 + ROWS * WORK.row;
/** The tool's position in wall coords and the lamp's strength. */
function tool(t: number): { w: V3; I: number; working?: boolean } {
  const p = padAt(t);
  if (p) return { w: [p[0], p[1], 70], I: 1, working: true };
  if (t < WORK.t0) {
    const k = ease(seg(t, 0.3, WORK.t0));
    return { w: [lerp(REST[0], START[0], k), lerp(REST[1], START[1], k), lerp(REST[2], START[2], k)], I: 0.35 + 0.65 * k };
  }
  const k = ease(seg(t, DONE_T, DONE_T + 0.9));
  return { w: [lerp(END[0], REST[0], k), lerp(END[1], REST[1], k), lerp(END[2], REST[2], k)], I: 1 - 0.65 * k };
}
/** Is the wall point (s along the worked panel, y) smooth yet? */
function smoothAt(s: number, y: number, t: number): boolean {
  const k = (t - WORK.t0) / WORK.row;
  if (k >= ROWS) return true;
  if (k < 0) return false;
  const r = Math.floor(k);
  const row = Math.floor((Y_TOP - y) / RH);
  if (y > Y_TOP) return k > 0.3; // the strip above the first pass goes with it
  if (y < Y_BOT) return k >= ROWS - 0.2;
  if (row < r) return true;
  if (row > r) return false;
  const p = padAt(t);
  if (!p) return false;
  return r % 2 === 0 ? s < p[0] : s > p[0];
}

// ---------- light
type Lamp = { p: V3; I: number };
const lampWorld = (t: number): Lamp => {
  const T = tool(t);
  return { p: WALL(T.w[0], T.w[1] + 90, T.w[2] + 120), I: T.I };
};
const falloff = (p: V3, L: Lamp, R = 950) => L.I * Math.exp(-((len3(sub(p, L.p)) / R) ** 2));

const fillPts = (g: Painter, pts: V3[], paint: Paint, a = 1) => g.fill((c) => path3(CAM, c, pts), paint, a);
const strokePts = (g: Painter, pts: V3[], paint: Paint, w: number, close = true) => g.stroke((c) => path3(CAM, c, pts, close), paint, w);
const centre4 = (q: V3[]): V3 => q.reduce<V3>((s, p) => add(s, [p[0] / 4, p[1] / 4, p[2] / 4]), [0, 0, 0]);

type SolidOpts = { top?: number; side?: number; lines?: number; acc?: number; amb?: number };
function solid(g: Painter, pts: Box, base: number, L: Lamp, { top = 1, side = 0.6, lines = 0, acc = 0, amb = 0.24 }: SolidOpts = {}) {
  const faces = boxFaces(CAM, pts);
  for (const [name, q] of faces) {
    const k = name === "top" ? top : side;
    fillPts(g, q, { tone: clamp(base * k * (amb + 1.05 * falloff(centre4(q), L, 1500))), acc });
  }
  if (lines) g.crisp(() => { for (const [, q] of faces) strokePts(g, q, lines, 0.6); });
}

// ---------- the room
function floor(g: Painter, L: Lamp) {
  // the floor: dark, with the lamp's pool in front of the wall
  const n = 9;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < 5; j++) {
      const s0 = 1400 + i * 600, s1 = s0 + 600, d0 = j * 500, d1 = d0 + 500;
      const q = [WALL(s0, 0, d0), WALL(s1, 0, d0), WALL(s1, 0, d1), WALL(s0, 0, d1)];
      const c = WALL((s0 + s1) / 2, 0, (d0 + d1) / 2);
      fillPts(g, q, { tone: 0.3 * falloff(c, L, 1500) + 0.02 });
    }
  // where the wall meets the floor
  g.crisp(() => strokePts(g, [WALL(-400, 0, 0), WALL(9000, 0, 0)], { tone: 0.3 }, 0.8, false));
}

// ---------- the wall's plaster cells
const C = 40; // plaster cell, mm
const NX = PANEL / C, NY = WALL_H / C;
/** Per cell (same on every panel): the two noise values of the rough texture. */
const NOISE = (() => {
  const n = new Float32Array(NX * NY), n2 = new Float32Array(NX * NY);
  for (let yi = 0; yi < NY; yi++)
    for (let xi = 0; xi < NX; xi++) {
      const x = xi * C, y = yi * C;
      n[yi * NX + xi] = Math.pow(hash(Math.floor(x / C), Math.floor(y / C)), 6);
      n2[yi * NX + xi] = hash(Math.floor(x / (C * 3)) + 7, Math.floor(y / (C * 2)));
    }
  return { n, n2 };
})();
/** A read from a per-cell array: the loops keep i inside the NX × NY cells. */
const at = (a: Float32Array | Float64Array, i: number): number => a[i]!;

/*
  The cells are not filled one by one (13,000 fills a frame cost 100+ ms). They are the band's
  backdrop (Band2D, pack shader): every frame each cell's tone goes into one texel of a small
  image (nine panel slots side by side, NX × NY each), and the shader lays it on the wall through
  the camera's exact homography, nearest-neighbour, so cells keep hard edges. It sits under the 2D
  passes exactly as if the wall had been drawn first, which is where the prototype drew it.
*/
type PanelGeo = { s0: number; xmin: Float64Array; xmax: Float64Array; ctr: Float64Array };
let geoKey = NaN;
let geo: Array<PanelGeo | null> = [];
function panels(t: number): Array<PanelGeo | null> {
  const dr = drive(t);
  if (dr === geoKey) return geo;
  geoKey = dr;
  geo = [];
  for (let k = 0; k <= 8; k++) {
    const s0 = panelS(k, t);
    if (s0 > 8600 || s0 + PANEL < 1200) {
      geo.push(null);
      continue;
    }
    const xmin = new Float64Array(NX), xmax = new Float64Array(NX), ctr = new Float64Array(NX * 3);
    for (let xi = 0; xi < NX; xi++) {
      const s = s0 + xi * C;
      const xs = [P(WALL(s, 0, 0)), P(WALL(s + C + 1, 0, 0)), P(WALL(s, WALL_H, 0)), P(WALL(s + C + 1, WALL_H, 0))].map((q) => q[0]);
      xmin[xi] = Math.min(...xs);
      xmax[xi] = Math.max(...xs);
      // a column's centre on the floor line: its x and z (y is the row's)
      ctr.set(WALL(s + C / 2, 0, 0), xi * 3);
    }
    geo.push({ s0, xmin, xmax, ctr });
  }
  return geo;
}

/** The row half of the lamp's falloff, per frame. */
const ROW_E = new Float64Array(NY);
const TEX_W = NX * 9;
const PIXELS = new Uint8Array(TEX_W * NY * 4);

/** The homography from the wall's plane (s along it, y up, homogeneous) to band space, and its inverse. */
const WALL_O = WALL(0, 0, 0), WALL_ES = sub(WALL(1, 0, 0), WALL_O);
const WALL_H3 = (() => {
  const d0 = sub(WALL_O, CAM.eye);
  const ey: V3 = [0, 1, 0];
  const row = (v: V3) => [dot(v, WALL_ES), dot(v, ey), dot(v, d0)];
  const X = row(CAM.r).map((x) => x * CAM.focal), Z = row(CAM.f), U = row(CAM.u);
  const Y = Z.map((z, i) => CAM.cy * z - CAM.focal * U[i]!);
  return invert3([X, Y, Z].flat());
})();

function invert3(m: number[]): number[] {
  const [a, b, c, d, e, f, g, h, i] = m as [number, number, number, number, number, number, number, number, number];
  const A = e * i - f * h, B = -(d * i - f * g), Cc = d * h - e * g;
  const det = a * A + b * B + c * Cc;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), Cc, -(a * h - b * g), a * e - b * d].map((x) => x / det);
}

function backdrop(t: number, W: number, L: Lamp): Backdrop {
  const G = panels(t);
  const half = W / 2 + 2;
  PIXELS.fill(0);
  const lp = L.p, I = L.I, R2 = 950 * 950;
  // The lamp's Gaussian falloff is separable on the wall: a cell's x and z depend only on its
  // column, its y only on its row. So exp(-(dx² + dy² + dz²) / R²) is a column term times a row term.
  for (let yi = 0; yi < NY; yi++) {
    const dy = yi * C + C / 2 - lp[1];
    ROW_E[yi] = Math.exp(-(dy * dy) / R2);
  }
  for (let k = 0; k <= 8; k++) {
    const pg = G[k];
    if (!pg) continue;
    const state = k > WORKED ? "smooth" : k < WORKED ? "rough" : "work";
    for (let xi = 0; xi < NX; xi++) {
      if (at(pg.xmax, xi) < -half || at(pg.xmin, xi) > half) continue;
      const dx = at(pg.ctr, xi * 3) - lp[0], dz = at(pg.ctr, xi * 3 + 2) - lp[2];
      const colE = I * Math.exp(-(dx * dx + dz * dz) / R2);
      for (let yi = 0; yi < NY; yi++) {
        const i = yi * NX + xi;
        const f = colE * at(ROW_E, yi) + 0.035;
        const x = xi * C, y = yi * C;
        const sm = state === "smooth" || (state === "work" && smoothAt(k * PANEL + x + C / 2, y + C / 2, t));
        // rough plaster under raking light: the texture (same on every panel) flares where the lamp is
        const tone = sm ? clamp(0.8 * f + 0.02) : clamp(f * (0.16 + 0.12 * at(NOISE.n2, i)) + Math.min(1, f * 1.6) ** 2 * 1.3 * at(NOISE.n, i));
        const v = Math.round(tone * 255);
        const o = (yi * TEX_W + k * NX + xi) * 4;
        PIXELS[o] = PIXELS[o + 1] = PIXELS[o + 2] = v;
        PIXELS[o + 3] = 255;
      }
    }
  }
  // band space → wall (s, y) → texture: u across the nine slots from slot 0's start, v up the wall
  const sFirst = panelS(0, t);
  const N = WALL_H3;
  const su = 1 / (9 * PANEL), sv = 1 / WALL_H;
  const T = [su * N[0]! - sFirst * su * N[6]!, su * N[1]! - sFirst * su * N[7]!, su * N[2]! - sFirst * su * N[8]!, sv * N[3]!, sv * N[4]!, sv * N[5]!, N[6]!, N[7]!, N[8]!];
  // column-major for GLSL: columns are (x, y, 1)'s coefficients
  return { pixels: PIXELS, w: TEX_W, h: NY, H: new Float32Array([T[0]!, T[3]!, T[6]!, T[1]!, T[4]!, T[7]!, T[2]!, T[5]!, T[8]!]) };
}

function wall(g: Painter, t: number, L: Lamp) {
  const G = panels(t);
  for (const pg of G) {
    if (!pg) continue;
    const s0 = pg.s0;
    // the joint between panels
    g.crisp(() => strokePts(g, [WALL(s0, 0, 1), WALL(s0, WALL_H, 1)], { tone: 0.06 + 0.3 * falloff(WALL(s0, 1300, 0), L) }, 0.8, false));
  }
  // the top edge of the wall, catching a little light
  g.crisp(() => strokePts(g, [WALL(-400, WALL_H, 0), WALL(9000, WALL_H, 0)], { tone: 0.16 }, 0.7, false));
}

// ---------- the robot
function robot(g: Painter, t: number, L: Lamp) {
  const R = (s: number, y: number, d: number) => WALL(S_ROBOT + s, y, D_ROBOT + d);
  const F = frame(R(0, 0, 0), WALL_A);
  // wheels (the near side): discs with a spoke that turns as it drives
  const spin = drive(t) * 3 * Math.PI; // 1.5 turns; the spoke is a full diameter, so the loop meets itself
  for (const sx of [-330, 330]) {
    const ctr = F(sx, 130, 330);
    const ring: V3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ring.push(F(sx + Math.cos(a) * 130, 130 + Math.sin(a) * 130, 330));
    }
    fillPts(g, ring, { tone: 0.06 + 0.25 * falloff(ctr, L, 1500) });
    g.crisp(() => {
      strokePts(g, ring, { tone: 0.5 * (0.4 + falloff(ctr, L, 1500)) }, 0.8);
      const a = spin;
      strokePts(g, [F(sx + Math.cos(a) * 110, 130 - Math.sin(a) * 110, 330), F(sx - Math.cos(a) * 110, 130 + Math.sin(a) * 110, 330)], { tone: 0.5 }, 0.8, false);
    });
  }
  // base
  solid(g, boxPts(F, 0, 0, 900, 300, 620, 140), 0.9, L, { top: 1, side: 0.55, lines: 0.5 });
  // a stripe of the accent on the base: it is a Mourad machine
  const stripe = [F(-450, 300, 311), F(450, 300, 311), F(450, 330, 311), F(-450, 330, 311)];
  fillPts(g, stripe, { tone: 0.9, acc: 1 });
  // mast to the shoulder
  solid(g, boxPts(F, 220, -150, 150, 900, 150, 440), 0.95, L, { top: 1, side: 0.6, lines: 0.5 });
  const sh = F(220, 1380, -150);
  // the arm: two links, true lengths, the elbow up and back
  const T = tool(t);
  const wrist = WALL(T.w[0], T.w[1], T.w[2] + 230);
  const el = elbow3(sh, wrist, 820, 800, F(220, 2600, 300));
  const link = (a: V3, b: V3, w0: number, w1: number) => {
    const A = P(a), Bp = P(b);
    const build = (c: CanvasRenderingContext2D) => limbPath(c, [A[0], A[1]], [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2], [Bp[0], Bp[1]], w0 * A[2], ((w0 + w1) / 2) * ((A[2] + Bp[2]) / 2), w1 * Bp[2]);
    const mid = lerp3(a, b, 0.5);
    g.fill(build, { tone: clamp(0.95 * (0.14 + 1.05 * falloff(mid, L, 1500))) });
    g.crisp(() => g.stroke(build, { tone: 0.55 }, 0.6));
  };
  link(sh, el, 150, 120);
  link(el, wrist, 120, 90);
  for (const [j, r] of [[sh, 120], [el, 105]] as const) {
    const q = P(j);
    g.fill((c) => c.arc(q[0], q[1], r * q[2], 0, 7), { tone: clamp(0.2 + 0.9 * falloff(j, L, 1500)) });
    g.crisp(() => g.stroke((c) => c.arc(q[0], q[1], r * q[2], 0, 7), { tone: 0.55 }, 0.6));
  }
  // the tool head: a flat trowel plate square to the wall, the lamp bar above it
  const ts = T.w[0], ty = T.w[1];
  const box = (s: number, y: number, d: number, ws: number, hy: number, dd: number) => {
    const P8: V3[] = [];
    for (const yy of [y, y + hy]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) P8.push(WALL(s + (a * ws) / 2, yy, d + (b * dd) / 2));
    return P8 as Box; // 2 levels × 4 corners
  };
  solid(g, box(ts, ty - 80, T.w[2] + 30, 420, 160, 50), 1.0, L, { top: 1, side: 0.7, lines: 0.6 });
  solid(g, box(ts, ty - 40, T.w[2] + 120, 120, 80, 160), 0.8, L, { lines: 0.5 });
  // the lamp: a bar of the accent, and its glow on the wall
  const lp = P(WALL(ts, ty + 110, T.w[2] + 70));
  const lamp = box(ts, ty + 90, T.w[2] + 70, 300, 30, 40);
  fillPts(g, lamp.slice(4), { tone: 0.6 + 0.4 * T.I, acc: 1 });
  fillPts(g, [lamp[3], lamp[2], lamp[6], lamp[7]], { tone: 0.5 + 0.5 * T.I, acc: 1 });
  g.fill((c) => c.arc(lp[0], lp[1], 46, 0, 7), { radial: [lp[0], lp[1], 46], stops: [[0, 0.7 * T.I, 0.8], [1, 0, 0]], acc: 1 });
}

// ---------- the person (drawn as an artist would, in the band's space)
const LOOKUP = track<number>([[0, 0.55], [0.6, 0.2], [1.4, 0], [7.6, 0], [8.3, 0.85], [10.6, 0.85], [11, 0.55]], LOOP);
const TAP = (t: number) => Math.max(0, Math.sin(seg(t, 0.75, 1.15) * Math.PI)) + Math.max(0, Math.sin(seg(t, 8.35, 8.75) * Math.PI));
const WALK = (t: number) => (t > DRIVE.t0 && t < DRIVE.t1 ? Math.sin(seg(t, DRIVE.t0, DRIVE.t1) * Math.PI * 4) : 0);
const TB: [V2, V2, V2, V2] = [[-60, 114], [8, 122], [12, 144], [-56, 136]];

function person(g: Painter, t: number, L: Lamp) {
  const up = LOOKUP(t), tap = TAP(t);
  const bob = -Math.abs(WALK(t)) * 2.2;
  const ctx = g.ctx;
  ctx.save();
  ctx.translate(140, 70 + bob);
  ctx.scale(0.82, 0.82);
  // the lights, in the figure's space: the tablet below the face, the work lamp far to the left
  const tab: V2 = [-26, 126];
  const lamp = P(L.p);
  const lampRel: V2 = [(lamp[0] - 140) / 0.82, (lamp[1] - 70 - bob) / 0.82];
  const glow = 0.75 + 0.25 * (L.I > 0.9 ? 1 : 0);
  const key = { hi: 1.0 * glow, lo: 0.1, body: 0.3, R: 190, rimW: 3.2 };
  type B = (c: CanvasRenderingContext2D) => unknown;
  const edge = (build: B, centre: V2) => rimLight(g, build, centre, lampRel, { tone: 0.5 + 0.5 * L.I }, 2.6);
  const form = (build: B, centre: V2) => {
    litForm(g, build, centre, tab, key);
    edge(build, centre);
  };
  const ring = (build: B) => g.stroke(build, 0, 2.2);
  // the far arm (his right), behind the torso: the hand holds the tablet's far edge
  // proportions in head heights (H = 50): shoulders 1.9 H across, elbows at the waist, upper arm 1.3 H
  const farArm = (c: CanvasRenderingContext2D) => limbPath(c, [-36, 54], [-52, 118], [-58, 128], 25, 18, 11);
  ring(farArm);
  form(farArm, [-46, 92]);
  // torso: three-quarter front, cut by the bottom edge
  const torso = (c: CanvasRenderingContext2D) => contour(c, [[-6, 34], [-22, 40], [-34, 48], [-38, 62], [-35, 92], [-30, 130], [-29, 170], [-31, 230], [37, 230], [36, 170], [37, 130], [42, 92], [46, 64], [42, 50], [30, 41], [14, 35]]);
  ring(torso);
  form(torso, [6, 110]);
  const neck = (c: CanvasRenderingContext2D) => contour(c, [[-9, 12], [11, 10], [16, 36], [-12, 38]]);
  form(neck, [2, 26]);
  // the head, bowed to the tablet and lifting to watch the robot; face toward the light (left)
  ctx.save();
  ctx.translate(4, 16);
  ctx.rotate(lerp(-0.34, 0.0, up));
  ctx.translate(-4, -16);
  const head = (c: CanvasRenderingContext2D) =>
    contour(c, [[2, -26], [15, -21], [20, -7], [17, 8], [10, 16], [5, 21], [-6, 24.5], [-11, 22], [-12.5, 17.5], [-14.5, 14.5], [-13.5, 11.5], [-20.5, 7], [-16.5, 0.5], [-18.5, -6], [-16, -15], [-10, -23]]);
  ring(head);
  form(head, [0, 0]);
  // the face catches the tablet's light from below
  g.clipTo(head, () => g.fill((c) => c.rect(-30, -30, 60, 60), { radial: [-22, 40, 52], stops: [[0, 0.9 * glow, 0.9], [0.6, 0.35 * glow, 0.5], [1, 0, 0]] }));
  // hair: a darker cap over the top and back of the head
  const hair = (c: CanvasRenderingContext2D) => contour(c, [[-10, -23], [2, -27], [15, -22], [21, -8], [17, 6], [11, 2], [7, -8], [-2, -15], [-9, -17]]);
  g.fill(hair, { tone: 0.08 });
  edge(hair, [6, -12]);
  form((c) => c.ellipse(9, 2, 3.2, 6, 0.15, 0, 7), [9, 2]); // the ear
  ctx.restore();
  // the tablet: held at the chest, tilted up toward his face; we see its screen at a slant
  const tb = (u: number, v: number): V2 => [lerp(lerp(TB[0][0], TB[1][0], u), lerp(TB[3][0], TB[2][0], u), v), lerp(lerp(TB[0][1], TB[1][1], u), lerp(TB[3][1], TB[2][1], u), v)];
  const quadAt = (u0: number, v0: number, u1: number, v1: number) => (c: CanvasRenderingContext2D) => {
    c.moveTo(...tb(u0, v0));
    c.lineTo(...tb(u1, v0));
    c.lineTo(...tb(u1, v1));
    c.lineTo(...tb(u0, v1));
    c.closePath();
  };
  // its light on him (behind the tablet)
  g.fill((c) => c.ellipse(-26, 104, 52, 26, 0.12, 0, 7), { radial: [-26, 112, 52], stops: [[0, 0.3 * glow, 0.5], [1, 0, 0]], acc: 0.5 });
  const tbPath = (c: CanvasRenderingContext2D) => {
    c.moveTo(...TB[0]);
    for (const q of TB.slice(1)) c.lineTo(...q);
    c.closePath();
  };
  g.fill(tbPath, 0.06);
  g.fill(quadAt(0.05, 0.1, 0.95, 0.9), 0.3 * glow);
  // the screen: the panel, its passes filling as the robot works, and a go button
  const prog = clamp((t - WORK.t0) / (WORK.row * ROWS));
  const done = t > DONE_T ? 1 - seg(t, DRIVE.t1, DRIVE.t1 + 0.3) : prog;
  g.crisp(() => {
    g.stroke(quadAt(0.08, 0.16, 0.55, 0.84), { tone: 0.6 }, 0.6);
    for (let r = 0; r < ROWS; r++) {
      const k = clamp(done * ROWS - r);
      if (k <= 0) continue;
      g.fill(quadAt(0.1, 0.18 + r * 0.08, 0.1 + 0.43 * k, 0.24 + r * 0.08), { tone: 0.9, acc: 1 });
    }
    const btn = tb(0.78, 0.5);
    g.fill((c) => c.arc(btn[0], btn[1], 3.4, 0, 7), padAt(t) ? { tone: 1, acc: 1 } : { tone: 0.55 });
    g.stroke(tbPath, { tone: 0.6 }, 0.8);
  });
  // the near arm (his left): upper arm down his side, forearm forward to the tablet; the thumb taps
  const wrist: V2 = [10 - tap * 4, 134 - tap * 3];
  const nearArm = (c: CanvasRenderingContext2D) => limbPath(c, [44, 56], [60, 120], wrist, 27, 19, 12);
  ring(nearArm);
  form(nearArm, [54, 96]);
  const hand = (c: CanvasRenderingContext2D) => handShape(c, wrist, [-1, -0.35], 17, 11, 1);
  ring(hand);
  form(hand, wrist);
  const farHand = (c: CanvasRenderingContext2D) => handShape(c, [-58, 128], [0.75, -0.2], 15, 10, -1);
  form(farHand, [-54, 128]);
  ctx.restore();
}

export const robotics: WorksScene = {
  loop: LOOP,
  key: 4.4,
  backdrop(t, { W }) {
    return backdrop(t, W, lampWorld(t));
  },
  draw(g, t) {
    const L = lampWorld(t);
    floor(g, L);
    wall(g, t, L);
    robot(g, t, L);
    g.occlude(() => person(g, t, L));
  },
};
