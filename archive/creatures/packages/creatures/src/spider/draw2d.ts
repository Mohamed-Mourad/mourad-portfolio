/*
  The lab's 2D layers, ported from the prototype's Specimen.annotate():
  - under the engraving (bg): the wall behind (pegboard, tools on hooks, a shelf of parts bins),
    the bench's edge and legs. Card mode (06, section 1) fills the ground first (the canvas is
    opaque), extends the pegboard, its panel seams, the shelf and its bins and the bench's edge
    past the card's sides and up behind the text, all fading in the bench lamp's falloff; the
    tools and the solder coil stay where they are. It is redrawn only when the camera moves.
  - over it (ov): the scanner's beam (and, in a card, its glyph scan of a letter), sparks, the
    laser dot, and the readouts: in a card only the state, and only while awake (06, section 1).
*/
import { clamp, follow60, lerp, project, smooth, ray, v3, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import { READOUT_ALPHA, type Fonts, type Palette, type Rect } from "../engine/types";
import type { Lab } from "./lab";
import type { Anchors } from "./scene";
import { BENCH, BIN, BOARD, DOCK, EXT, MOTOR, PAD, SHELF_Z as SHELF_STAGE, SHELF_Z_CARD, TOOLS_DZ_CARD, WT, WY, lamp2d } from "./world";

const NAMES = {
  bin: "parts bin", pad: "hand-off pad", turret: "sensor turret", carapace: "carapace module", coxa: "coxa servo", knee: "knee actuator", ram: "hydraulic ram", battery: "battery pack", palp: "gripper palps",
  arm: "arm A-1", board: "breadboard", dock: "charging dock", motor: "DC motor", led: "LED",
} as const;
type Key = keyof typeof NAMES;
const KEYS = Object.keys(NAMES) as Key[];
type Cand = [Key, Vec3, number, string?];

export type Frame2D = {
  w: number; h: number; dpr: number; VP: Mat4; S: number; dt: number; reduced: boolean;
  laser: Vec3 | null; bodyScreen: Vec2; anchors: Anchors;
  /** Card: the pointer when it is over no bench (the laser dot rests where it points). */
  dot: Vec2 | null;
  /** Card: the letter being scanned and its box in canvas px (no label: DESIGN.md). */
  glyph: { box: Rect; k: number } | null;
  /** Card: the readout's opacity (0 hides it) and the padding it sits at. */
  readout: number; pad: number;
  /** Card: the text limiter's boxes (06, section 1) in canvas CSS px with their luminance caps; the 2D wall keeps under them itself. */
  caps: CapBox[];
};
export type CapBox = { x0: number; y0: number; x1: number; y1: number; cap: number; soft: number };

const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
/** The largest ink alpha over the ground whose luminance stays under `cap`, for the canvas's sRGB blending. */
function alphaFor(cap: number, ink: readonly number[], ground: readonly number[]) {
  const Y = (a: number) => [0, 1, 2].reduce((s, i) => s + [0.2126, 0.7152, 0.0722][i]! * lin(ground[i]! + a * (ink[i]! - ground[i]!)), 0);
  let lo = 0, hi = 1;
  for (let k = 0; k < 20; k++) { const m = (lo + hi) / 2; if (Y(m) < cap) lo = m; else hi = m; }
  return lo;
}

export class Draw2D {
  private labels = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<Key, number>;
  private lastLabelPos: Partial<Record<Key, Cand>> = {};
  private bgKey = "";
  private clock = 0;
  constructor(
    private ob: CanvasRenderingContext2D,
    private o: CanvasRenderingContext2D,
    private palette: Palette,
    private fonts: Fonts,
    private card: boolean,
  ) {}

  /** Forces the wall layer to be redrawn (a resize clears the canvas). */
  invalidate() { this.bgKey = ""; }

  draw(lab: Lab, F: Frame2D, clock: number) {
    this.clock = clock;
    const key = `${F.w}|${F.h}|${F.dpr}|${this.ob.canvas.width}|${this.ob.canvas.height}|${Array.prototype.join.call(F.VP, ",")}|${F.caps.map((c) => [c.x0, c.y0, c.x1, c.y1, c.cap].join(",")).join(";")}`;
    if (key !== this.bgKey) { this.bgKey = key; this.wall(F); }
    this.overlay(lab, F);
  }

  private wall(F: Frame2D) {
    const { w, h, dpr: d, VP } = F, ob = this.ob, card = this.card, P = (p: readonly number[]) => project(VP, p, w, h);
    const ink = (a: number) => `rgba(${this.palette.inkRgb},${a})`;
    ob.setTransform(d, 0, 0, d, 0, 0); ob.clearRect(0, 0, w, h); ob.lineCap = "round"; ob.lineJoin = "round";
    // the ground: the world's darkest value, so the whole canvas is opaque
    ob.fillStyle = `rgb(${this.palette.groundRgb})`; ob.fillRect(0, 0, w, h);
    const line = (pts: readonly (readonly number[])[], alpha: number, lw = 1) => {
      const qs = pts.map(P);
      ob.strokeStyle = ink(alpha); ob.lineWidth = lw; ob.beginPath(); qs.forEach((q, i) => { if (i) ob.lineTo(q[0], q[1]); else ob.moveTo(q[0], q[1]); }); ob.stroke();
    };
    // a line in pieces, each at the lamp's falloff where it is (card)
    const faded = (a: readonly number[], b: readonly number[], alpha: number, lw = 1, n = 24) => {
      for (let i = 0; i < n; i++) {
        const p = v3.lerp(a, b, i / n), q = v3.lerp(a, b, (i + 1) / n), m = v3.lerp(p, q, 0.5), f = lamp2d(m[0], m[2]);
        if (f * alpha > 0.004) line([p, q], alpha * f, lw);
      }
    };
    const { x: X, yF } = BENCH, SHELF_Z = card ? SHELF_Z_CARD : SHELF_STAGE, tdz = card ? TOOLS_DZ_CARD : 0;
    // ---- the wall behind: pegboard, tools on hooks, a shelf of parts bins (under the engraving)
    if (!card) {
      for (let x = -X + 0.06; x < X; x += 0.1) for (let z = 0.12; z < WT - 0.05; z += 0.1) { const q = P([x, WY, z]); ob.fillStyle = ink(0.16); ob.fillRect(q[0] - 1, q[1] - 1, 2, 2); }
      line([[-X, WY, 0], [-X, WY, WT]], 0.14); line([[X, WY, 0], [X, WY, WT]], 0.14);
      line([[-X, WY, SHELF_Z], [X, WY, SHELF_Z]], 0.3, 1.2);
    } else {
      // the pegboard runs on across the wall: only the dots the card can see, batched by their faded alpha
      let x0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const [sx, sy] of [[0, 0], [w, 0], [0, h], [w, h]] as const) {
        const [p0, p1] = ray(VP, sx, sy, w, h), dy = p1[1] - p0[1];
        if (Math.abs(dy) < 1e-9) continue; const t = (WY - p0[1]) / dy, g = v3.lerp(p0, p1, t);
        x0 = Math.min(x0, g[0]); x1 = Math.max(x1, g[0]); z1 = Math.max(z1, g[2]);
      }
      const buckets = new Map<number, number[]>();
      const i0 = Math.ceil((Math.max(x0, -EXT.wallX) - (-X + 0.06)) / 0.1) - 1, i1 = Math.floor((Math.min(x1, EXT.wallX) - (-X + 0.06)) / 0.1) + 1;
      const j1 = Math.floor((Math.min(z1, EXT.wallZ) - 0.12) / 0.1) + 1;
      for (let i = i0; i <= i1; i++) for (let j = 0; j <= j1; j++) {
        const x = -X + 0.06 + i * 0.1, z = 0.12 + j * 0.1;
        const q = P([x, WY, z]); if (q[0] < -2 || q[0] > w + 2 || q[1] < -2 || q[1] > h + 2) continue;
        const a = Math.round(0.16 * lamp2d(x, z) * 200) / 200; if (a < 0.01) continue;
        let list = buckets.get(a); if (!list) buckets.set(a, (list = [])); list.push(q[0], q[1]);
      }
      for (const [a, list] of buckets) { ob.fillStyle = ink(a); ob.beginPath(); for (let k = 0; k < list.length; k += 2) ob.rect(list[k]! - 1, list[k + 1]! - 1, 2, 2); ob.fill(); }
      // the panel seams (the prototype's two, and more panels either side), the shelf along the wall
      for (const sx of [-3 * X, -X, X, 3 * X]) faded([sx, WY, 0], [sx, WY, EXT.wallZ], 0.14, 1, 16);
      faded([-EXT.wallX, WY, SHELF_Z], [EXT.wallX, WY, SHELF_Z], 0.3, 1.2, 56);
    }
    // The prototype's nine bins only: repeated along the overscanned shelf they read as a printed strip (06, review).
    const bins = [0, 9];
    for (let i = bins[0]!; i < bins[1]!; i++) {
      const x0 = -1.32 + i * 0.3, f = card ? lamp2d(x0 + 0.12, SHELF_Z) : 1; if (f < 0.02) continue;
      line([[x0, WY, SHELF_Z], [x0, WY, SHELF_Z + 0.13], [x0 + 0.24, WY, SHELF_Z + 0.13], [x0 + 0.24, WY, SHELF_Z]], 0.2 * f); line([[x0 + 0.08, WY, SHELF_Z + 0.065], [x0 + 0.16, WY, SHELF_Z + 0.065]], 0.25 * f);
    }
    // pliers, screwdriver, wrench: line drawings on hooks
    const tool = (pts: ReadonlyArray<readonly [number, number]>, s = 0.2) => line(pts.map(([x, z]) => [x, WY, z + tdz]), s, 1);
    tool([[-1.1, 0.82], [-1.08, 0.6], [-1.12, 0.38]]); tool([[-1.1, 0.82], [-1.12, 0.6], [-1.06, 0.38]]); tool([[-1.13, 0.84], [-1.07, 0.84]]);
    tool([[-0.82, 0.86], [-0.82, 0.7]], 0.24); tool([[-0.835, 0.7], [-0.805, 0.7], [-0.81, 0.42], [-0.83, 0.42], [-0.835, 0.7]]);
    tool([[-0.6, 0.85], [-0.6, 0.45]]); tool([[-0.63, 0.88], [-0.6, 0.85], [-0.57, 0.88]]); tool([[-0.63, 0.42], [-0.6, 0.45], [-0.57, 0.42]]);
    // a coil of solder wire on a hook
    for (let k = 0; k < 3; k++) line(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 6.283; return [1.0 + 0.09 * Math.cos(a), WY, 0.62 + tdz + k * 0.012 + 0.09 * Math.sin(a)]; }), 0.18);
    // the bench's edge and legs
    if (!card) { line([[-X, yF, -0.08], [X, yF, -0.08]], 0.3); line([[-X, yF, -0.08], [-X, yF, -0.9]], 0.18); line([[X, yF, -0.08], [X, yF, -0.9]], 0.18); }
    else {
      faded([-EXT.bench, yF, -0.08], [EXT.bench, yF, -0.08], 0.3, 1, 56);
      for (const lx of [-3 * X, -X, X, 3 * X]) faded([lx, yF, -0.08], [lx, yF, EXT.floorZ], 0.18, 1, 4);
    }
    // The 2D layer is not under the lines pass's limiter: under the text it is clamped to the same
    // caps here ("darken" keeps the lesser of each channel), with the same soft edge, at 60% of the
    // cap so the engraving drawn over it still fits.
    if (F.caps.length) {
      const { ink: ik, ground: gr } = this.palette, rgb = (a: number) => `rgb(${[0, 1, 2].map((i) => Math.round((gr[i]! + a * (ik[i]! - gr[i]!)) * 255)).join(",")})`;
      ob.save(); ob.globalCompositeOperation = "darken";
      for (const c of F.caps) {
        const a = alphaFor(c.cap * 0.6, ik, gr);
        for (let k = 4; k >= 0; k--) { const e = (c.soft * k) / 4; ob.fillStyle = rgb(lerp(a, 1, smooth(k / 4))); ob.fillRect(c.x0 - e, c.y0 - e, c.x1 - c.x0 + 2 * e, c.y1 - c.y0 + 2 * e); }
      }
      ob.restore();
    }
  }

  private overlay(lab: Lab, F: Frame2D) {
    const { w, h, dpr: d, VP, S, laser, anchors } = F, o = this.o, sp = lab.spider, P = (p: readonly number[]) => project(VP, p, w, h);
    o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, w, h); o.lineCap = "round"; o.lineJoin = "round";
    const { inkRgb, accentRgb } = this.palette, ink = (a: number) => `rgba(${inkRgb},${a})`, yel = (a: number) => `rgba(${accentRgb},${a})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${this.fonts.mono}`;
    const line = (pts: readonly (readonly number[])[], style: string, lw = 1) => { o.strokeStyle = style; o.lineWidth = lw; o.beginPath(); pts.forEach((p, i) => { const q = P(p); if (i) o.lineTo(q[0], q[1]); else o.moveTo(q[0], q[1]); }); o.stroke(); };
    const { x: X, yF } = BENCH;
    if (!this.card) {
      o.font = mono(10.5); o.fillStyle = ink(0.5); o.textAlign = "center";
      const a = P([-X, yF, -0.2]), b = P([X, yF, -0.2]); line([[-X, yF, -0.2], [X, yF, -0.2]], ink(0.3));
      for (const q of [a, b]) { o.strokeStyle = ink(0.3); o.beginPath(); o.moveTo(q[0] - 4, q[1] + 4); o.lineTo(q[0] + 4, q[1] - 4); o.stroke(); }
      o.fillText("725", (a[0] + b[0]) / 2, a[1] + 14); o.textAlign = "left";
      const dq = P([DOCK.c[0], DOCK.c[1] + 0.25, 0.02]); o.fillText("DOCK · 24 V", dq[0] - 30, dq[1]);
    }
    // ---- the scanner's beam
    const lenses = anchors.lenses;
    if (sp.scanT && lenses.length === 2) {
      const T = sp.scanT, e = P(v3.lerp(lenses[0]!, lenses[1]!, 0.5)), rr = T.r * 0.9;
      const ax = [Math.cos(sp.yaw + Math.PI / 2), Math.sin(sp.yaw + Math.PI / 2)] as const, k = 0.5 + 0.5 * Math.sin(sp.scan * Math.PI * 4 - Math.PI / 2);
      const a = P([T.at[0] - ax[0] * rr, T.at[1] - ax[1] * rr, T.at[2]]), b = P([T.at[0] + ax[0] * rr, T.at[1] + ax[1] * rr, T.at[2]]), m = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)] as const;
      const tq = P(T.at), bx = 14 + 6 * Math.sin(this.clock * 6);
      this.beam(e, a, b, m, [tq[0], tq[1]], bx, bx, T.name.toUpperCase(), ink);
    }
    // ---- the glyph scan (card): the same beam and brackets, sized to the letter
    if (F.glyph && lenses.length === 2) {
      const g = F.glyph, e = P(v3.lerp(lenses[0]!, lenses[1]!, 0.5)), cx = g.box.x + g.box.w / 2, cy = g.box.y + g.box.h / 2;
      const k = 0.5 + 0.5 * Math.sin(g.k * Math.PI * 4 - Math.PI / 2), a: Vec2 = [g.box.x, cy], b: Vec2 = [g.box.x + g.box.w, cy], m: Vec2 = [lerp(a[0], b[0], k), cy];
      const pulse = 2 * Math.sin(this.clock * 6);
      this.beam(e, a, b, m, [cx, cy], g.box.w / 2 + 6 + pulse, g.box.h / 2 + 6 + pulse, null, ink);
    }
    // ---- sparks
    for (const s of sp.sparks) { const q = P(s.p), a = clamp(1 - s.life / 0.9, 0, 1); o.fillStyle = `rgba(255,236,150,${a})`; o.beginPath(); o.arc(q[0], q[1], 1.6 * a + 0.4, 0, 7); o.fill(); }
    // ---- the laser dot (in a card it also rests on whatever is under the pointer where there is no bench: the wall, the text)
    const dot: Vec2 | null = laser ? (() => { const q = P(laser); return [q[0], q[1]] as Vec2; })() : F.dot;
    if (dot) {
      const g = o.createRadialGradient(dot[0], dot[1], 0, dot[0], dot[1], 16); g.addColorStop(0, yel(0.55)); g.addColorStop(1, yel(0)); o.fillStyle = g; o.beginPath(); o.arc(dot[0], dot[1], 16, 0, 7); o.fill();
      o.fillStyle = "rgba(255,248,214,1)"; o.beginPath(); o.ellipse(dot[0], dot[1], 3, 2, 0, 0, 7); o.fill();
    }
    if (this.card) {
      // the state, only while awake: the still (one image for every card width) carries no label
      if (F.readout >= 0.01) { o.fillStyle = ink(READOUT_ALPHA * F.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(sp.state, w - F.pad, h - F.pad); o.textAlign = "left"; }
      return;
    }
    // ---- labels where you point
    const cands: Cand[] = [];
    if (laser) {
      const p = P(laser), near = (q: Vec3) => Math.hypot(q[0] - p[0], q[1] - p[1]), add = (k: Key, wpt: readonly number[]) => { const q = P(wpt); cands.push([k, q, near(q)]); };
      add("turret", anchors.turret); add("carapace", anchors.carapace); add("battery", anchors.battery); add("palp", anchors.palp); add("arm", anchors.arm);
      add("board", [BOARD.c[0], BOARD.c[1], 0.03]); add("bin", [BIN.c[0], BIN.c[1], 0.05]); add("pad", [PAD[0], PAD[1], 0.01]); add("dock", [DOCK.c[0], DOCK.c[1], 0.02]); add("motor", [MOTOR.c[0], MOTOR.c[1], 0.12]);
      let b1: Cand | null = null, b2: Cand | null = null, b3: Cand | null = null;
      for (const [L, H, K] of anchors.legJ) {
        const qh = P(H), qk = P(K), qr = P(v3.lerp(H, K, 0.35));
        if (!b1 || near(qh) < b1[2]) b1 = ["coxa", qh, near(qh)]; if (!b2 || near(qk) < b2[2]) b2 = ["knee", qk, near(qk), L.name]; if (!b3 || near(qr) < b3[2]) b3 = ["ram", qr, near(qr)];
      }
      for (const b of [b1, b2, b3]) if (b) cands.push(b);
      let bl: Cand | null = null; for (const l of lab.leds) { const q = P(l.pos); if (!bl || near(q) < bl[2]) bl = ["led", q, near(q)]; } if (bl) cands.push(bl);
    }
    cands.sort((a, b) => a[2] - b[2]); const show = new Map(cands.filter((c) => c[2] < 0.3 * S).slice(0, 3).map((c) => [c[0], c] as const));
    const hs = F.bodyScreen, placed: { l: number[]; r: number[] } = { l: [], r: [] }, fl = follow60(0.14, F.dt);
    KEYS.forEach((key, idx) => {
      const shown = show.get(key); if (shown) this.lastLabelPos[key] = shown;
      this.labels[key] = F.reduced ? (shown ? 1 : 0) : lerp(this.labels[key], shown ? 1 : 0, fl); const a = this.labels[key]; if (a < 0.01) return;
      const c = this.lastLabelPos[key]; if (!c) return; const p = c[1];
      let dx = p[0] - hs[0], dy = p[1] - hs[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (l < 4) { dx = 0.7; dy = -0.7; }
      const right = dx >= 0, ex = p[0] + dx * 40; let ey = p[1] + dy * 40 - 20; const col = placed[right ? "r" : "l"]; for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34; col.push(ey);
      const lx = ex + (right ? 26 : -26), name = key === "knee" ? `knee actuator ${c[3]}` : NAMES[key];
      o.globalAlpha = a; o.strokeStyle = ink(0.55); o.lineWidth = 1; o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
      o.fillStyle = ink(0.95); o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill(); o.textAlign = right ? "left" : "right";
      o.font = `italic 400 17px ${this.fonts.serif}`; o.fillText(name, lx + (right ? 6 : -6), ey + 5);
      o.fillStyle = ink(0.45); o.font = mono(9.5); o.fillText(`02.${String(idx + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
      o.textAlign = "left"; o.globalAlpha = 1;
    });
    // ---- caption and readouts
    o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${this.fonts.serif}`; o.fillText("Fig. 02, Arachne machina", 30, h - 46);
    o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MOURAD ROBOTICS · UNIT 02 · BENCH R-2" : "MOURAD ROBOTICS · UNIT 02", 30, h - 26);
    const lit = lab.board.filter(Boolean).length;
    const rows: Array<[string, number, number]> = [[sp.say ? `${sp.state} · ${sp.say.toUpperCase()}` : sp.state, 0.88, 500], [`BATTERY ${Math.round(sp.battery * 100)}% · BOARD ${lit}/5 LIT · BIN ${lab.leds.filter((l) => l.state === "bin").length}`, 0.55, 400], [`ARM A-1 ${lab.arm.state}${lab.arm.say ? " · " + lab.arm.say : ""}`, 0.55, 400]];
    o.textAlign = "right";
    if (w >= 640) rows.forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
    else rows.slice(0, 2).forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
    o.textAlign = "left";
  }

  /** The scanner: a fan of light from the lenses to the target's edge a-b, a bright sweep line to m, corner brackets around c and the label. */
  private beam(e: readonly number[], a: readonly number[], b: readonly number[], m: readonly number[], c: Vec2, bx: number, by: number, label: string | null, ink: (a: number) => string) {
    const o = this.o, yel = (al: number) => `rgba(${this.palette.accentRgb},${al})`; void ink;
    o.fillStyle = yel(0.08); o.beginPath(); o.moveTo(e[0]!, e[1]!); o.lineTo(a[0]!, a[1]!); o.lineTo(b[0]!, b[1]!); o.closePath(); o.fill();
    o.strokeStyle = yel(0.3); o.lineWidth = 1; o.beginPath(); o.moveTo(e[0]!, e[1]!); o.lineTo(a[0]!, a[1]!); o.moveTo(e[0]!, e[1]!); o.lineTo(b[0]!, b[1]!); o.stroke();
    o.strokeStyle = yel(0.9); o.lineWidth = 1.4; o.beginPath(); o.moveTo(e[0]!, e[1]!); o.lineTo(m[0]!, m[1]!); o.stroke();
    o.strokeStyle = yel(0.7); o.lineWidth = 1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { o.beginPath(); o.moveTo(c[0] + sx * bx, c[1] + sy * (by - 6)); o.lineTo(c[0] + sx * bx, c[1] + sy * by); o.lineTo(c[0] + sx * (bx - 6), c[1] + sy * by); o.stroke(); }
    if (label) { o.font = `500 10px ${this.fonts.mono}`; o.fillStyle = yel(0.95); o.fillText(label, c[0] + bx + 6, c[1] - by); }
  }
}
