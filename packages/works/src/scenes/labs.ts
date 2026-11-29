/*
  Labs, "night shift". A dark room; the laptop screen is the only light. Over his right shoulder we
  watch him at his bench: a development board on standoffs right in front of him, the laptop beside
  it on the desk, turned toward his face. One hand steadies the board, the other seats a jumper wire
  on its header; the board wakes, the laptop runs (a terminal scrolls, 0s and 1s fall, a bar
  fills), the status LED goes blue, the screen brightens and so does he. He pulls the wire; the
  terminal clears. 11 s loop, key beat 4.6 s.

  The props are real objects in millimetres, seen through one camera (../camera.ts), so the desk,
  the laptop and the bench share one perspective. The person is drawn as an artist would, on joints
  placed in the same space: shoulders, elbows and hands.
  Ported from the v7 prototype (scripts/mockups/the-works/v7/labs.js). Founder-approved 29 Nov 2026.
*/
import type { Paint, Painter, WorksScene } from "../band";
import { add, boxFaces, boxPts, camera, frame, lerp3, mapT, path3, project, sub, len3, type Box, type Quad, type V2, type V3 } from "../camera";
import { clamp, contour, dirOf, easeOut, handPose, lerp, limbPath, litForm, seg, track } from "../figure";

const LOOP = 11;
const CAM = camera([0, 1150, 1500], [-55, 0, -170], 800, 138);
const P = (p: V3) => project(CAM, p);

// The bench: the board on the desk in front of him.
const BENCH_C: V3 = [66, 0, -150];
const BENCH = frame(BENCH_C, (-6 * Math.PI) / 180);
const SBC = { x: 0, z: 0, w: 220, d: 170 }; // the dev board, on standoffs (its top at y 10)
const HEADER = { x0: -84, x1: 72, z: SBC.z - 73, rows: 2, n: 20 };
const pin = (i: number, row = 0) => BENCH(SBC.x + lerp(HEADER.x0, HEADER.x1, i / (HEADER.n - 1)), 16, HEADER.z + row * 5);
const PIN = 8;

// The laptop: beside the bench on the same line, turned toward his face.
const LAP_C: V3 = [-170, 0, -250];
const LAP_A = 0.75 * Math.atan2(-(260 - LAP_C[0]), 60 - LAP_C[2]); // turned toward his head
const LAP = frame(LAP_C, LAP_A);
const LID = { w: 250, h: 164, tilt: (15 * Math.PI) / 180, hz: -86, y: 12 };
const lidPt = (u: number, v: number) => LAP(lerp(-LID.w / 2, LID.w / 2, u), LID.y + v * LID.h * Math.cos(LID.tilt), LID.hz - v * LID.h * Math.sin(LID.tilt));
const SCREEN_C = lidPt(0.5, 0.52);
const LIGHT = P(SCREEN_C);

const ON = (t: number) => t >= 1.9 && t < 9.55;
const RUN = (t: number) => (t >= 10 ? 0 : seg(t, 2.3, 7.2));
const GLOW = (t: number) => 0.75 + 0.25 * (RUN(t) > 0 && RUN(t) < 1 ? 1 : RUN(t) >= 1 ? 0.6 : 0) * (t < 9.7 ? 1 : 1 - seg(t, 9.7, 10));

// The wire hand: from the board's edge to the header and back (world mm, the wrist).
const above = (p: V3, dy: number, dz = 0): V3 => [p[0], p[1] + dy, p[2] + dz];
const WIRE = track<V3>(
  [
    [0, above(BENCH(70, 0, 150), 40)],
    [0.9, above(pin(PIN), 46, 50)],
    [1.5, above(pin(PIN), 40, 50)],
    [1.85, above(pin(PIN), 34, 58)], // pushes the wire home
    [2.6, above(pin(PIN), 34, 58)],
    [3.4, above(BENCH(70, 0, 150), 40)],
    [7.7, above(BENCH(70, 0, 150), 40)],
    [8.4, above(pin(PIN), 34, 58)],
    [8.9, above(pin(PIN), 34, 58)],
    [9.5, above(pin(PIN), 56, 50)], // pulls it
    [10.3, above(BENCH(70, 0, 150), 42)],
  ],
  LOOP,
);
// The steadying hand on the board's front corner.
const STEADY = track<V3>(
  [
    [0, BENCH(-14, 20, 116)],
    [1.4, BENCH(-22, 14, 104)],
    [2.8, BENCH(-22, 14, 104)],
    [3.6, BENCH(-14, 20, 116)],
    [8.0, BENCH(-14, 20, 116)],
    [8.6, BENCH(-22, 14, 104)],
    [9.8, BENCH(-22, 14, 104)],
    [11, BENCH(-14, 20, 116)],
  ],
  LOOP,
);
const LOOK = track<number>([[0, 0], [2.5, 0], [3.2, 1], [8.0, 1], [8.6, 0], [11, 0]], LOOP);

// ---------- drawing helpers
const fillPts = (g: Painter, pts: V3[], paint: Paint, a = 1) => g.fill((c) => path3(CAM, c, pts), paint, a);
const strokePts = (g: Painter, pts: V3[], paint: Paint, w: number, close = true) => g.stroke((c) => path3(CAM, c, pts, close), paint, w);
/** Light from the screen on a world point: 0 to 1, falling off with distance. */
const lightAt = (p: V3, I: number) => I * Math.exp(-((len3(sub(p, SCREEN_C)) / 900) ** 2));
const shade = (p: V3, base: number, I: number) => clamp(base * (0.25 + 0.95 * lightAt(p, I)));
const centre4 = (q: V3[]): V3 => q.reduce<V3>((s, p) => add(s, [p[0] / 4, p[1] / 4, p[2] / 4]), [0, 0, 0]);

type SolidOpts = { edge?: number; acc?: number; top?: number; side?: number; lines?: number };
/** A box drawn face by face, each face shaded by how it faces the screen and how near it is. */
function solid(g: Painter, pts: Box, base: number, I: number, { edge = 0, acc = 0, top = 1, side = 0.62, lines = 0 }: SolidOpts = {}) {
  const faces = boxFaces(CAM, pts);
  for (const [name, q] of faces) {
    const k = name === "top" ? top : side;
    fillPts(g, q, { tone: shade(centre4(q), base * k, I), acc });
  }
  // line-work: the visible faces' edges, crisp, as in a technical drawing over the engraving
  if (lines) g.crisp(() => { for (const [, q] of faces) strokePts(g, q, lines * (0.55 + 0.45 * I), 0.6); });
  else if (edge) g.crisp(() => strokePts(g, pts.slice(4), edge, 0.7));
}

function room(g: Painter, t: number) {
  const I = GLOW(t);
  const deskTop: V3[] = [[-2400, 0, -1100], [2400, 0, -1100], [2400, 0, 0], [-2400, 0, 0]];
  // the desk: a pool of the screen's light, falling off into the dark
  const pool = P([LAP_C[0] + 230, 0, LAP_C[2] + 90]);
  g.clipTo((c) => path3(CAM, c, deskTop), () => {
    const ctx = g.ctx;
    ctx.translate(pool[0], pool[1]);
    ctx.scale(1.3, 0.55);
    g.fill((c) => c.rect(-600, -600, 1200, 1200), { radial: [0, 0, 150], stops: [[0, 0.42 * I, 1], [0.45, 0.18 * I, 0.85], [0.8, 0.04 * I, 0.35], [1, 0, 0]] });
  });
  // its front edge, catching a little light
  g.crisp(() => g.stroke((c) => path3(CAM, c, [[-2400, 0, 0], [2400, 0, 0]], false), 0.24, 1));
}

function laptop(g: Painter, t: number) {
  const I = GLOW(t) * 1.1;
  // base, keyboard well and lid: static under a given light, so baked once per light level
  g.cached("laptop", String(I), () => {
    solid(g, boxPts(LAP, 0, 0, 250, 12, 172), 0.5, I, { top: 0.75, side: 0.4, lines: 0.45 });
    // keyboard well and trackpad, a little darker than the deck
    fillPts(g, [LAP(-106, 12.2, -76), LAP(106, 12.2, -76), LAP(106, 12.2, 4), LAP(-106, 12.2, 4)], { tone: shade(LAP(0, 12, -36), 0.22, I) });
    for (let r = 0; r < 5; r++) {
      const z = -72 + r * 15;
      fillPts(g, [LAP(-102, 12.4, z), LAP(102, 12.4, z), LAP(102, 12.4, z + 9), LAP(-102, 12.4, z + 9)], { tone: shade(LAP(0, 12, z), 0.42, I) });
    }
    fillPts(g, [LAP(-40, 12.2, 26), LAP(40, 12.2, 26), LAP(40, 12.2, 70), LAP(-40, 12.2, 70)], { tone: shade(LAP(0, 12, 50), 0.36, I) });
    // lid: a thin slab; its screen inset by the bezel
    const lid = [lidPt(0, 0), lidPt(1, 0), lidPt(1, 1), lidPt(0, 1)];
    fillPts(g, lid, 0.12);
    g.crisp(() => strokePts(g, lid, 0.34, 0.9));
  });
  onScreen(g, t);
}

/** The terminal, drawn in the screen's own 120 × 80 space and mapped onto the lid in thin strips. */
const SW = 120, SH = 80;
// 11 strips map the screen within 0.16 band px of the prototype's 44 (measured), at a quarter of the cost.
const STRIPS = 11, BEZ = 0.035;
function onScreen(g: Painter, t: number) {
  const ctx = g.ctx;
  const S = (u: number, v: number) => P(lidPt(lerp(BEZ, 1 - BEZ, u), lerp(0.05, 0.96, v)));
  for (let i = 0; i < STRIPS; i++) {
    const u0 = i / STRIPS, u1 = (i + 1) / STRIPS;
    const a0 = S(u0, 1), a1 = S(u1, 1), b0 = S(u0, 0), b1 = S(u1, 0);
    const x0 = a0[0], x1 = a1[0];
    if (Math.abs(x1 - x0) < 0.01) continue;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(a0[0], a0[1]);
    ctx.lineTo(a1[0], a1[1]);
    ctx.lineTo(b1[0], b1[1]);
    ctx.lineTo(b0[0], b0[1]);
    ctx.closePath();
    ctx.clip();
    // affine for this strip: content x u0..u1 → x0..x1; content y 0..SH → top..bottom (with the slant)
    const sx = (x1 - x0) / ((u1 - u0) * SW);
    const top0 = a0[1], bot0 = b0[1];
    const ky = (bot0 - top0) / SH;
    const slant = (a1[1] - a0[1]) / (x1 - x0);
    ctx.transform(sx, slant * sx, 0, ky, x0 - u0 * SW * sx, top0 - slant * sx * u0 * SW);
    screen(g, t);
    ctx.restore();
  }
}

const TERM = [34, 52, 28, 61, 44, 22, 57, 38, 49, 30, 63, 26, 41, 55, 33];
function screen(g: Painter, t: number) {
  const run = RUN(t), on = ON(t), I = GLOW(t);
  const ctx = g.ctx;
  const vis = t < 9.7 ? 1 : t < 10 ? 1 - seg(t, 9.7, 10) : seg(t, 10.1, 10.7);
  g.fill((c) => c.rect(-2, -2, SW + 4, SH + 4), 0.1 * I);
  const keep = g.alpha;
  g.alpha = vis;
  const lh = 7.2, x = 6;
  const lines = Math.floor(lerp(3, 26, run)) + (on ? 1 : 0);
  const scroll = Math.max(0, (lines - 8) * lh);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, SW, SH - 15);
  ctx.clip();
  for (let i = 0; i < lines; i++) {
    const y = 5 + i * lh - scroll;
    if (y < -6) continue;
    g.rrect(x, y, 3.2, 3.2, 1, i === 0 || i === 3 ? { tone: 0.95, acc: 1 } : 0.55);
    g.rrect(x + 6, y, TERM[i % TERM.length]! * 0.92, 3.2, 1.5, i === lines - 1 && run >= 1 ? { tone: 1, acc: 1 } : 0.88);
  }
  const cy = 5 + Math.min(lines, 9) * lh - (lines > 8 ? lh : 0);
  if (Math.floor(t * 2.2) % 2 === 0 && cy < SH - 20) g.rrect(x, cy, 4, 4.6, 0.5, 0.95);
  g.crisp(() => {
    // the page's own mono (Geist Mono), never a system stand-in
    ctx.font = `600 7px ${g.mono}`;
    ctx.textAlign = "center";
    for (let j = 0; j < 4; j++) {
      const speed = 22 + j * 7, off = (j * 37) % 23;
      for (let r = 0; r < 10; r++) {
        let y = 3 + r * 8;
        const live = run > 0 && run < 1;
        if (live || on) y += (t * speed + off) % 8;
        if (y > SH - 20) continue;
        const sd = (r * 7 + j * 13 + Math.floor(live ? (t * speed) / 8 : 0)) % 11;
        const head = live && r === Math.floor(((t * speed) / 8 + j * 3) % 10);
        ctx.globalAlpha = vis;
        ctx.fillStyle = g.crispCss(head ? { tone: 1, acc: 1 } : live ? 0.3 + 0.5 * (r / 10) : 0.22);
        ctx.fillText(sd % 3 === 0 ? "0" : "1", SW - 34 + j * 9, y + 6);
      }
    }
  });
  ctx.restore();
  const pb = { x: 6, y: SH - 11, w: SW - 12, h: 5.5 };
  g.crisp(() => g.stroke((c) => c.roundRect(pb.x, pb.y, pb.w, pb.h, 2), 0.45, 1));
  if (run > 0) g.rrect(pb.x + 1.5, pb.y + 1.5, (pb.w - 3) * easeOut(run), pb.h - 2.5, 1, { tone: 1, acc: 1 });
  g.alpha = keep;
}

const B = (x: number, y: number, z: number) => BENCH(SBC.x + x, y, SBC.z + z);
const HOLES: V2[] = [[-100, -76], [100, -76], [100, 76], [-100, 76]];
const TRACES: Array<[V2, V2]> = [[[40, -40], [60, -66]], [[52, -30], [80, -66]], [[56, 20], [80, 8]], [[56, 40], [76, 52]], [[-50, 50], [-62, 58]]];

/** The board and everything on it that does not change under a given light. */
function board(g: Painter, I: number) {
  // the USB cable from the board's ports to the laptop, lying on the desk
  const cab: Quad = [B(-112, 4, -40), B(-150, 0.5, -60), LAP(160, 0.5, -10), LAP(125, 6, -20)];
  g.stroke((c) => {
    const p = mapT(cab, P);
    c.moveTo(p[0][0], p[0][1]);
    c.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
  }, shade(cab[1], 0.38, I), 2.2);
  // its shadow on the desk, then the board on standoffs
  fillPts(g, [B(-108, 0.2, -80), B(116, 0.2, -80), B(116, 0.2, 92), B(-108, 0.2, 92)], 0.0, 0.7);
  for (const [x, z] of HOLES) solid(g, boxPts(BENCH, SBC.x + x, SBC.z + z, 7, 8, 7), 0.6, I);
  solid(g, boxPts(BENCH, SBC.x, SBC.z, SBC.w, 2, SBC.d, 8), 0.5, I, { top: 0.9, side: 0.5, lines: 0.62 });
  // ports along the left edge, toward the laptop: two USB stacks, Ethernet, a barrel jack (bright metal)
  for (const [z, w, h, d] of [[-56, 30, 26, 24], [-26, 30, 26, 24], [8, 34, 24, 30], [46, 20, 16, 16]] as const) solid(g, boxPts(BENCH, SBC.x - SBC.w / 2 + 14, SBC.z + z, w, h, d, 10), 1.1, I, { top: 1.0, side: 0.6, lines: 0.75 });
  // the 40-pin header's black housing along the back edge
  solid(g, boxPts(BENCH, SBC.x + (HEADER.x0 + HEADER.x1) / 2, HEADER.z + 2.5, HEADER.x1 - HEADER.x0 + 10, 4, 11, 10), 0.05, I, { lines: 0.4 });
  // chips: dark, flat
  solid(g, boxPts(BENCH, SBC.x + 80, SBC.z + 52, 28, 2.4, 22, 10), 0.04, I, { lines: 0.5 });
  solid(g, boxPts(BENCH, SBC.x - 74, SBC.z + 58, 22, 2.4, 18, 10), 0.04, I, { lines: 0.5 });
  solid(g, boxPts(BENCH, SBC.x + 80, SBC.z + 8, 20, 2.4, 20, 10), 0.04, I, { lines: 0.5 });
  // the compute module under a big heatsink: a dark block, then fins across the view (bright bands, dark gaps)
  const hx = SBC.x - 6, hz = SBC.z + 6;
  solid(g, boxPts(BENCH, hx, hz, 122, 6, 122, 10), 0.04, I, { lines: 0.45 });
  for (let k = 0; k < 10; k++) solid(g, boxPts(BENCH, hx, hz - 56 + k * 12.4, 118, 30, 3.2, 16), 0.85, I, { top: 1.2, side: 0.55, lines: 0.85 });
  g.crisp(() => {
    // header pins
    for (let row = 0; row < HEADER.rows; row++)
      for (let i = 0; i < HEADER.n; i++) {
        const p = P(pin(i, row));
        g.fill((c) => c.rect(p[0] - 0.8, p[1] - 1.2, 1.6, 1.8), 0.85);
      }
    // mounting holes
    for (const [x, z] of HOLES) {
      const p = P(B(x, 10.2, z));
      g.stroke((c) => c.ellipse(p[0], p[1], 2.2, 1.3, 0, 0, 7), 0.5, 0.8);
    }
    // traces from the module to the header and the chips
    for (const [a, b2] of TRACES) {
      const p0 = P(B(a[0], 10.1, a[1])), p1 = P(B(b2[0], 10.1, a[1])), p2 = P(B(b2[0], 10.1, b2[1]));
      g.stroke((c) => { c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); }, 0.36, 0.6, 1, null);
    }
  });
}

function bench(g: Painter, t: number) {
  const I = GLOW(t) * 1.15, on = ON(t);
  g.cached("board", String(I), () => board(g, I));
  // status LED at the front-left corner: blue while the board runs
  const led = P(B(-86, 12, 74));
  g.crisp(() => g.fill((c) => c.arc(led[0], led[1], 1.6, 0, 7), on ? { tone: 1, acc: 1 } : 0.3));
  if (on) g.fill((c) => c.arc(led[0], led[1], 12, 0, 7), { radial: [led[0], led[1], 12], stops: [[0, 0.9], [1, 0]], acc: 1 }, 0.6);
  // a small sensor module on the desk behind the board, the jumper's other end
  g.cached("sensor", String(I), () => {
    solid(g, boxPts(BENCH, SBC.x + 40, SBC.z - 130, 40, 4, 28), 0.7, I, { top: 0.8, lines: 0.5 });
    solid(g, boxPts(BENCH, SBC.x + 40, SBC.z - 130, 12, 8, 12, 4), 0.05, I, { lines: 0.4 });
  });
}

/** A jumper wire in 3D: a soft arc between a and b, drawn crisply. */
function wire(g: Painter, a: V3, b: V3, tone: number, acc: number, w = 1.2) {
  const m1 = lerp3(a, b, 0.3), m2 = lerp3(a, b, 0.7);
  const lift = 26;
  const ctl: Quad = [a, add(m1, [0, lift, 0]), add(m2, [0, lift, 0]), b];
  const p = mapT(ctl, P);
  g.crisp(() => g.stroke((c) => { c.moveTo(p[0][0], p[0][1]); c.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]); }, { tone, acc }, w));
}

/** The figure (as approved): three-quarters from behind, seated close to the bench, drawn in band
 *  space; its hands land on the bench's projected points. Head 48 tall, shoulders 2.5 head-widths. */
const FX = 36;
function figure(g: Painter, t: number): V2 {
  const I = GLOW(t), look = LOOK(t);
  g.ctx.save();
  g.ctx.translate(FX, 0);
  const light: V2 = [LIGHT[0] - FX, LIGHT[1]];
  const Pf = (p: V3): V2 => { const q = P(p); return [q[0] - FX, q[1]]; };
  const opts = { hi: 0.95 * I, lo: 0.12, body: 0.55, R: 320, rimW: 3.5 };
  const ctx = g.ctx;
  // his right arm, in front of his body (so from behind it is hidden by his back): only the forearm
  // and hand show past his side, reaching to the header with the wire
  const wr = Pf(WIRE(t));
  const rEl: V2 = [72 + (wr[0] - 4) * 0.2, 166 + (wr[1] - 120) * 0.25];
  const rArm = (c: CanvasRenderingContext2D) => limbPath(c, [118, 150], rEl, wr, 19, 14, 9);
  g.stroke(rArm, 0, 1.6);
  const far = { ...opts, hi: 0.9 * I, body: 0.3, R: 380, rimW: 2.2 };
  litForm(g, rArm, [70, 170], light, far);
  const d = dirOf(rEl, wr);
  const a = Math.atan2(d[1], d[0]) - 0.25;
  const dir: V2 = [Math.cos(a), Math.sin(a)];
  const hw = (c: CanvasRenderingContext2D) => handPose(c, wr, dir, 0.14, "pinch", 1);
  g.stroke(hw, 0, 1.6);
  litForm(g, hw, [wr[0] + dir[0] * 10, wr[1] + dir[1] * 10], light, { ...far, body: 0.45 });
  const torso = (c: CanvasRenderingContext2D) =>
    contour(c, [
      [62, 112], [46, 120], [36, 134], [34, 162], [40, 204], [46, 246],
      [126, 246], [130, 204], [138, 158], [134, 130], [116, 117], [94, 110],
    ]);
  litForm(g, torso, [90, 180], light, opts);
  litForm(g, (c) => contour(c, [[62, 102], [88, 104], [94, 126], [56, 126]]), [76, 116], light, opts);
  ctx.save();
  ctx.translate(76, 104);
  ctx.rotate(lerp(-0.2, 0.02, look));
  ctx.translate(-76, -104);
  const head = (c: CanvasRenderingContext2D) =>
    contour(c, [
      [74, 62], [89, 67], [97, 80], [97, 96], [92, 108], [82, 115], [69, 115], [60, 110],
      [55.5, 100], [55, 89], [58, 77], [64, 67],
    ]);
  litForm(g, head, [77, 89], light, opts);
  litForm(g, (c) => c.ellipse(84, 92, 4, 7, 0.1, 0, 7), [84, 92], light, { ...opts, rimW: 1.5 });
  ctx.restore();
  // his left arm, nearer us: the elbow by his side, the hand steadying the board's front corner
  const st = Pf(STEADY(t));
  const sh: V2 = [42, 140];
  const el: V2 = [26, 212];
  const arm = (c: CanvasRenderingContext2D) => limbPath(c, sh, el, st, 21, 16, 10);
  g.stroke(arm, 0, 1.6);
  litForm(g, arm, [(sh[0] + st[0]) / 2 + 6, (sh[1] + st[1]) / 2], light, { ...opts, hi: 1.0 * I, body: 0.66, R: 420 });
  const ds = dirOf(el, st);
  const as = Math.atan2(ds[1], ds[0]) - 0.15;
  const hs = (c: CanvasRenderingContext2D) => handPose(c, st, [Math.cos(as), Math.sin(as)], 0.16, "flat", -1);
  g.stroke(hs, 0, 1.6);
  litForm(g, hs, [st[0] + 4, st[1]], light, { ...opts, hi: 1.05 * I, body: 0.78, R: 420, rimW: 2.5 });
  g.ctx.restore();
  return [wr[0] + FX + dir[0] * 172 * 0.16, wr[1] + dir[1] * 172 * 0.16];
}

function jumperInHand(g: Painter, t: number, tip: V2) {
  const seated = ON(t);
  const from = BENCH(SBC.x + 40, 8, SBC.z - 122);
  if (seated) wire(g, pin(PIN), from, 0.95, 1, 1.5);
  else {
    const a = P(from), b = tip;
    g.crisp(() => g.stroke((c) => { c.moveTo(a[0], a[1]); c.bezierCurveTo(a[0], a[1] - 30, b[0] + 10, b[1] - 30, b[0], b[1]); }, { tone: 0.95, acc: 1 }, 1.5));
  }
}

export const labs: WorksScene = {
  loop: LOOP,
  key: 4.6,
  draw(g, t) {
    g.cached("room", String(GLOW(t)), () => room(g, t));
    laptop(g, t);
    bench(g, t);
    let tip: V2 = [0, 0];
    g.occlude(() => (tip = figure(g, t)));
    jumperInHand(g, t, tip);
  },
};
