/*
  Specimen 03, the octopus (Labs). A port of experiments/creatures/octopus/index.html
  (prototype 5): the Specimen class's camera, input and drawing, split into step() and draw().
  Stage mode is the prototype's #stage; card mode its compact #slot with the changes in
  docs/design/morad-com/05-creatures-in-cards.md ("Changed from the prototypes"):
  - scale S = h / 1.45 (height term only); lines phased from the canvas centre; ground --bg-1;
  - no entrance (it starts at rest at the den); it settles and stops (`calm`);
  - no tap actions; the state readout sits at --creature-inset and only shows while engaged.
*/
import { hex } from "../engine/gl";
import { DEG, M4, Spring, clamp, follow, follow60, lerp, prng, v3, type Mat4, type Vec3 } from "../engine/math";
import { READOUT_ALPHA, type Creature, type CreatureFactory, type Host, type Input, type Sample } from "../engine/types";
import { Renderer, buildArms, type Item } from "./render";
import { ARM_RANDS, JAR, NP, OS, Octopus, ROCKS, TANK, type OInput } from "./sim";

// a model matrix from a centre and two axes (x, y); z completes the frame
function frameM(c: readonly number[], x0: readonly number[], y0: readonly number[]): Mat4 {
  const y = v3.norm(y0), x = v3.norm(v3.sub(x0, v3.scale(y, v3.dot(x0, y)))), z = v3.cross(x, y);
  return new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, c[0]!, c[1]!, c[2]!, 1]);
}

const NAMES = { mantle: "mantle", eye: "eye", siphon: "siphon", arm: "arm", sucker: "suckers", web: "interbrachial web", den: "den", part: "M8 hex nut" } as const;
type Key = keyof typeof NAMES;
const KEYS = Object.keys(NAMES) as Key[];
type Cand = [Key, Vec3, number, string?];
/** The prototype's one `rand` stream: random calls its first frame's motes make. */
const MOTE_RANDS = 54 * 5;

const RAMP_HEX = ["#0a1330", "#1a3a8f", "#2f6bff", "#8ab0ff", "#eaf1ff"];

const createOctopus: CreatureFactory = (host: Host): Creature => new OctopusCreature(host);
export default createOctopus;

class OctopusCreature implements Creature {
  readonly ok: boolean = false;
  readonly glCanvas: HTMLCanvasElement | null = null;
  readonly primeSteps: number;
  private host: Host;
  private card: boolean;
  private bg: HTMLCanvasElement;
  private cv: HTMLCanvasElement;
  private ov: HTMLCanvasElement;
  private o: CanvasRenderingContext2D;
  private ob: CanvasRenderingContext2D;
  private r: Renderer | null = null;
  private rand: () => number;
  oc: Octopus;
  private camAz = new Spring(0, 2.5, 1);
  private camEl = new Spring(0, 2.5, 1);
  private light: Vec3 = [-0.4, -0.7, 0.75];
  private lightMoving = false;
  private stillT = 0;
  private tapTouch: Vec3 | null = null;
  private tapTouchUntil = 0;
  private simT = 0;
  private ev: { tapBody?: boolean; threat?: boolean; drop?: [number, number] } = {};
  private labels: Record<Key, number> = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<Key, number>;
  private lastLabelPos: Partial<Record<Key, Cand>> = {};
  private S = 100;
  private clock = 0;
  private motes: [number, number, number, number, number][];
  private VP: Mat4 | null = null;
  private cam: Vec3 = [0, 0, 0];
  private headScreen: Vec3 | null = null;
  private anchors: Record<"mantle" | "eye" | "siphon" | "den", Vec3> | null = null;
  private glass: Vec3 | null = null;
  private touch: Vec3 | null = null;
  private wasEngaged = false;
  /** Card mode: the state readout's alpha, 1 while engaged. */
  private readout = 0;
  private insetW = -1;
  private inset = 16;

  constructor(host: Host) {
    this.host = host;
    this.card = host.mode === "card";
    this.bg = host.canvas();
    this.cv = host.canvas();
    this.ov = host.canvas();
    this.o = this.ov.getContext("2d")!;
    this.ob = this.bg.getContext("2d")!;
    // The prototype has one `rand` stream: the stage's octopus is built first (24 calls), then the
    // card's (24), then each draws its motes on its first frame (stage 270, then card 270). Each
    // instance has its own stream with the prototype's seed, burning what the other would use.
    this.rand = prng(53);
    const burn = (n: number) => { for (let i = 0; i < n; i++) this.rand(); };
    if (this.card) burn(ARM_RANDS);
    this.oc = new Octopus(this.rand, this.card);
    if (!this.card) burn(ARM_RANDS);
    else burn(MOTE_RANDS);
    const rand = this.rand, X = TANK.x, WL = TANK.water;
    this.motes = Array.from({ length: 54 }, () => [(rand() * 2 - 1) * X, TANK.yF + rand() * (TANK.yB - TANK.yF), rand() * WL, rand() * 6.28, 0.3 + rand() * 0.7]);
    // Card mode: 1/60 s steps from construction to the true rest (arms laid on the sand, calm 0), measured.
    this.primeSteps = this.card ? 451 : 0;

    const gl = this.cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const ramp = RAMP_HEX.map((h, i) => (i === 2 ? host.palette.accent : hex(h)));
    try {
      this.r = new Renderer(gl, this.cv, host.palette.ink, new Float32Array(ramp.flat()));
    } catch {
      this.r = null;
      return;
    }
    this.ok = true;
    this.glCanvas = this.cv;
  }

  // ---------------------------------------------------------------- camera and projection
  private camera(w: number, h: number) {
    const S = this.card ? h / 1.45 : w < 600 ? Math.min(w / 2.45, h / 1.9) : Math.min(w / 2.75, h / 1.62);
    this.S = S;
    const D = 6, fovy = 2 * Math.atan(h / 2 / (S * D)), az = this.camAz.x, el = (h > w * 1.2 ? 26 : 14) * DEG + this.camEl.x; // tall screens look down into the tank
    const ctr: Vec3 = [-0.02, 0, this.card ? 0.46 : 0.5], eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)]);
    return { VP: M4.mul(M4.persp(fovy, w / h, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1])), cam: eye, S };
  }
  private project(VP: Mat4, p: readonly number[], w: number, h: number): Vec3 {
    const x = VP[0]! * p[0]! + VP[4]! * p[1]! + VP[8]! * p[2]! + VP[12]!, y = VP[1]! * p[0]! + VP[5]! * p[1]! + VP[9]! * p[2]! + VP[13]!, ww = VP[3]! * p[0]! + VP[7]! * p[1]! + VP[11]! * p[2]! + VP[15]!;
    return [((x / ww) * 0.5 + 0.5) * w, (1 - ((y / ww) * 0.5 + 0.5)) * h, ww];
  }
  // where a screen point meets the front glass, if it is on the tank
  glassAt(VP: Mat4, x: number, y: number, w: number, h: number, zmax = TANK.water): Vec3 | null {
    const inv = M4.inv(VP), nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2, a = M4.apply4(inv, [nx, ny, -1, 1]), b = M4.apply4(inv, [nx, ny, 1, 1]);
    const p0: Vec3 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], p1: Vec3 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]], t = (TANK.yF - p0[1]) / (p1[1] - p0[1]), g = v3.lerp(p0, p1, t);
    return Math.abs(g[0]) < TANK.x && g[2] > 0 && g[2] < zmax ? g : null;
  }

  // ---------------------------------------------------------------- input
  move(q: Sample, p: Sample, v: number) {
    const hs = this.headScreen;
    if (hs && v > 2400) {
      const sx = p.x - q.x, sy = p.y - q.y, L2 = sx * sx + sy * sy || 1, k = clamp(((hs[0] - q.x) * sx + (hs[1] - q.y) * sy) / L2, 0, 1);
      if (Math.hypot(q.x + sx * k - hs[0], q.y + sy * k - hs[1]) < 0.35 * this.S) this.ev.threat = true;
    }
  }
  press(p: Sample, input: Input) {
    if (this.card) return;
    const hs = this.headScreen;
    if (hs && Math.hypot(p.x - hs[0], p.y - hs[1]) < 0.3 * this.S) this.ev.tapBody = true;
    else {
      const g = this.VP && this.glassAt(this.VP, p.x, p.y, input.w, input.h, TANK.top + 0.35);
      if (g && g[2] > 0.8) this.ev.drop = [clamp(g[0], -TANK.x + 0.1, TANK.x - 0.1), -0.25 + this.rand() * 0.5];
      else if (g) { this.tapTouch = g; this.tapTouchUntil = this.simT + 3.5; }
    }
  }
  rest() {
    this.oc.rest();
    this.stillT = 0;
  }
  focusPoint(w: number, h: number) {
    const S = h / 1.45;
    return { x: w / 2 + 0.3 * S, y: h / 2 - 0.15 * S };
  }

  // ---------------------------------------------------------------- simulation
  step(input: Input) {
    const { dt, w, h, reduced } = input, oc = this.oc;
    this.simT += dt;
    if (this.card && input.engaged && !this.wasEngaged) oc.wake();
    this.wasEngaged = input.engaged;
    if (!reduced) this.clock += dt * oc.calm;
    const ptr = input.pointer && input.inside ? input.pointer : null;
    const px = ptr ? clamp((ptr.x / w) * 2 - 1, -1, 1) : 0, py = ptr ? clamp((ptr.y / h) * 2 - 1, -1, 1) : 0;
    this.camAz.set(px * 7 * DEG); this.camEl.set(-py * 3 * DEG);
    if (reduced) { this.camAz.snap(); this.camEl.snap(); } else { this.camAz.step(dt); this.camEl.step(dt); }
    const { VP, cam } = this.camera(w, h);
    this.VP = VP; this.cam = cam;
    const glass = ptr ? this.glassAt(VP, ptr.x, ptr.y, w, h) : null;
    this.stillT = glass && input.speed < 380 ? this.stillT + dt : 0;
    const touch = glass && this.stillT > 0.6 ? glass : this.simT < this.tapTouchUntil ? this.tapTouch : null;
    const inp: OInput = { glass, touch, inside: input.inside, hoverMax: this.card ? 0.38 : 0.6, engaged: input.engaged, ...this.ev };
    oc.update(dt, inp, reduced);
    this.ev = {};
    this.glass = glass; this.touch = touch;
    // the cursor is a lamp from outside the glass
    let lt = v3.norm([-0.4, -0.7, 0.75]);
    if (glass) lt = v3.norm([glass[0] - oc.p[0], -1.1, glass[2] - 0.2 + 0.6]);
    this.light = v3.norm(v3.lerp(this.light, lt, reduced ? 1 : 1 - Math.exp(-dt * 5)));
    this.lightMoving = v3.len(v3.sub(this.light, lt)) > 2e-3;
    this.headScreen = this.project(VP, oc.frameB().H, w, h);
    if (this.card) this.readout = reduced ? (input.engaged ? 1 : 0) : lerp(this.readout, input.engaged ? 1 : 0, follow(8, dt));
  }

  settled(input: Input) {
    const oc = this.oc;
    if (input.reduced) {
      if (this.card) return !oc.busy && (input.engaged || this.readout < 0.01);
      return !oc.busy && KEYS.every((k) => this.labels[k] < 0.01 || this.labels[k] > 0.99);
    }
    if (!this.card) return false; // an octopus is never entirely still
    return (
      !input.engaged && oc.calm < 0.01 && oc.home && !oc.explore && oc.blink === 0 && v3.len(oc.v) < 1e-3 && oc.armMotion < 1e-5 &&
      !oc.grains.length && !oc.parts.some((p) => p.state === "falling") && this.readout < 0.01 &&
      this.camAz.settled(1e-4) && this.camEl.settled(1e-4) && !this.lightMoving
    );
  }

  quiet(input: Input) {
    const oc = this.oc;
    const quiet = !input.inside && !oc.busy && !oc.explore && !oc.parts.some((p) => p.state === "falling") && !oc.grains.length && this.simT > this.tapTouchUntil;
    return quiet ? 26 : 0;
  }

  // ---------------------------------------------------------------- drawing
  draw(input: Input) {
    const r = this.r;
    if (!r) return;
    const { w, h, dpr } = input, oc = this.oc;
    if (!this.VP) { const c = this.camera(w, h); this.VP = c.VP; this.cam = c.cam; }
    const VP = this.VP, cam = this.cam, S = this.S;
    // the scene
    const B = oc.frameB(), { H, f, r: rr, nC, mC } = B, mAxis = B.m;
    const bth = oc.breath.x * oc.calm * Math.sin(oc.t * 2 * Math.PI * 0.3) * 0.5 + (0.35 - oc.contract) * 0.9, br = 1 + 0.05 * bth;
    const eyes = [-1, 1].map((s) => v3.add(H, v3.add(v3.scale(rr, s * 0.074 * OS), v3.add(v3.scale(f, 0.028 * OS), v3.scale(mAxis, 0.042 * OS)))));
    const sA = v3.add(H, v3.add(v3.scale(rr, 0.09 * OS), v3.add(v3.scale(f, -0.03 * OS), v3.scale(mAxis, -0.012 * OS)))), sB = v3.add(sA, v3.add(v3.scale(rr, 0.035 * OS), v3.add(v3.scale(f, 0.03 * OS), v3.scale(mAxis, -0.02 * OS))));
    this.anchors = { mantle: v3.add(mC, v3.scale(mAxis, 0.14 * OS)), eye: eyes[1]!, siphon: sB, den: [JAR.mouth, JAR.y, JAR.z + JAR.rn] };
    buildArms(oc, r);
    const items: Item[] = [
      { mesh: "cube", model: M4.T(0, 0.025, -0.05), scale: [TANK.x, TANK.yB - TANK.yF, 0.05].map((v, i) => (i === 1 ? v / 2 : v)), tone: 0.32, pattern: 7, cast: false },
      ...ROCKS.map(([c, s]): Item => ({ mesh: "sphere", model: M4.T(c[0], c[1], c[2]), scale: s, tone: 0.36 })),
      { mesh: "tube", tone: 0.6, pattern: 5, noise: 1.6 },
      { mesh: "web", tone: 0.24, pattern: 3, noise: 1.6, cast: false },
      { mesh: "sphere", model: frameM(mC, rr, mAxis), scale: [0.14 * OS * br * (0.6 + 0.4 * oc.sq.x), 0.22 * OS * br * oc.sq.x, 0.13 * OS * br * (0.6 + 0.4 * oc.sq.x)], tone: 0.62, pattern: 3, shape: 1 },
      { mesh: "sphere", model: frameM(nC, rr, mAxis), scale: [0.1 * OS, 0.1 * OS, 0.085 * OS], tone: 0.62, pattern: 3 },
      { mesh: "sphere", model: frameM(H, rr, f), scale: [0.11 * OS, 0.1 * OS, 0.088 * OS], tone: 0.62, pattern: 3 },
      { mesh: "sphere", model: frameM(v3.add(H, v3.scale(mAxis, -0.065 * OS)), rr, f), scale: [0.08 * OS, 0.08 * OS, 0.05 * OS], tone: 0.6, pattern: 3 },
      ...eyes.map((e): Item => ({ mesh: "sphere", model: M4.T(e[0], e[1], e[2]), scale: [0.036 * OS, 0.036 * OS, 0.036 * OS], tone: 0.62, pattern: 4 })),
      ...eyes.map((e): Item => ({ mesh: "sphere", model: frameM(v3.add(e, v3.scale(mAxis, 0.026 * OS)), rr, f), scale: [0.03 * OS, 0.026 * OS, 0.014 * OS], tone: 0.62, pattern: 3 })),
      { mesh: "sphere", model: frameM(v3.lerp(sA, sB, 0.5), rr, v3.sub(sB, sA)), scale: [0.016 * OS * (1 + 0.15 * bth), v3.len(v3.sub(sB, sA)) * 0.62, 0.016 * OS * (1 + 0.15 * bth)], tone: 0.6, pattern: 3 },
      ...oc.parts.map((p): Item => ({ mesh: "hex", model: frameM(p.pos, [Math.cos(p.rot), Math.sin(p.rot), 0], p.state === "falling" ? [Math.sin(p.rot) * 0.5, 0.4, 1] : [0, 0, 1]), scale: [0.045, 0.045, 0.019], tone: 0.8, pattern: 6 })),
    ];
    // a nut lies flat: give the prism its own z axis
    for (const it of items)
      if (it.mesh === "hex" && it.model) {
        const m = it.model, x = [m[0]!, m[1]!, m[2]!], z = [m[4]!, m[5]!, m[6]!], y = v3.cross(z, x);
        it.model = new Float32Array([x[0]!, x[1]!, x[2]!, 0, y[0], y[1], y[2], 0, z[0]!, z[1]!, z[2]!, 0, m[12]!, m[13]!, m[14]!, 1]);
      }
    const key = v3.norm([0.42, 0.34, 1]), LVP = M4.mul(M4.ortho(-1.75, 1.75, -1.5, 1.5, 0.5, 10), M4.lookAt(v3.add([0, 0, 0.3], v3.scale(key, 5)), [0, 0, 0.3], [0, 1, 0]));
    r.draw({
      VP, cam, items, light: this.light, key, LVP, skin: [oc.mottle.x, oc.dark.x, oc.pale.x, oc.cloud.x], gaze: oc.gaze, time: oc.cloudPh, clock: this.clock, blink: oc.blink, pupil: oc.pupil.x,
      fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)),
      lines: { spacing: (this.card ? 2.4 : 2.6) * dpr, bloom: 0.32, bloomLod: this.card ? 2.6 : 3.4, origin: this.card ? this.cv.width / 2 : 0, bg: this.host.palette.ground },
    });
    this.annotate(input, VP, S, this.glass, this.touch);
  }

  private annotate(input: Input, VP: Mat4, S: number, glass: Vec3 | null, touch: Vec3 | null) {
    const { w, h, dpr: d } = input, o = this.o, ob = this.ob, oc = this.oc, P = (p: readonly number[]) => this.project(VP, p, w, h);
    const { inkRgb, accentRgb } = this.host.palette, fonts = this.host.fonts;
    for (const c of [o, ob]) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = "round"; c.lineJoin = "round"; }
    const ink = (a: number) => `rgba(${inkRgb},${a})`, blue = (a: number) => `rgba(${accentRgb},${a})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${fonts.mono}`;
    const line = (c: CanvasRenderingContext2D, pts: readonly (readonly number[])[], style: string, lw = 1, dash: number[] | null = null) => {
      c.strokeStyle = style; c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath();
      pts.forEach((p, i) => { const q = P(p); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
      c.stroke(); if (dash) c.setLineDash([]);
    };
    const { x: X, yF, yB, water: WL, top: TP } = TANK;
    // ---- the tank behind: back edges, back water line (under the engraving)
    line(ob, [[-X, yB, 0], [-X, yB, TP], [X, yB, TP], [X, yB, 0]], ink(0.16));
    line(ob, [[-X, yF, TP], [-X, yB, TP]], ink(0.16)); line(ob, [[X, yF, TP], [X, yB, TP]], ink(0.16));
    const ripple = Math.max(0, ...oc.parts.map((p) => p.splash || 0)), wl = (x: number) => WL + ripple * 0.012 * Math.sin(x * 14 + oc.t * 9);
    line(ob, Array.from({ length: 40 }, (_, i) => { const x = -X + (i / 39) * 2 * X; return [x, yB, wl(x)]; }), blue(0.35));
    line(ob, [[-X, yB, WL], [-X, yF, WL]], blue(0.25)); line(ob, [[X, yB, WL], [X, yF, WL]], blue(0.25));
    // ---- light falling through the surface (under the engraving)
    const ck = this.clock;
    for (let i = 0; i < 4; i++) {
      const x0 = -0.9 + i * 0.62 + 0.08 * Math.sin(ck * 0.25 + i * 1.7), sk = 0.42, wd = 0.16 + 0.06 * Math.sin(ck * 0.31 + i);
      const a = P([x0 - wd, 0.2, WL]), b = P([x0 + wd, 0.2, WL]), c = P([x0 + wd + sk, 0.2, 0]), e = P([x0 - wd + sk * 0.8, 0.2, 0]);
      const g = ob.createLinearGradient(0, a[1], 0, c[1]); g.addColorStop(0, `rgba(140,175,255,${0.05 + 0.02 * Math.sin(ck * 0.5 + i * 2)})`); g.addColorStop(1, "rgba(140,175,255,0)");
      ob.fillStyle = g; ob.beginPath(); ob.moveTo(a[0], a[1]); ob.lineTo(b[0], b[1]); ob.lineTo(c[0], c[1]); ob.lineTo(e[0], e[1]); ob.closePath(); ob.fill();
    }
    // ---- the jar den: glass drawn as apparatus (under the engraving)
    const circ = (x: number, rr: number, n = 36): Vec3[] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [x, JAR.y + Math.cos(a) * rr, JAR.z + Math.sin(a) * rr]; });
    for (const [x, rr] of [[JAR.x0, JAR.r], [JAR.x1, JAR.r], [JAR.neck, JAR.rn], [JAR.mouth, JAR.rn]] as const) line(ob, circ(x, rr), ink(0.32), 1);
    for (const a of [Math.PI / 2, -Math.PI / 2, 0.35, Math.PI + 0.35]) {
      const s = Math.sin(a), c = Math.cos(a);
      line(ob, [[JAR.x0, JAR.y + c * JAR.r, JAR.z + s * JAR.r], [JAR.x1, JAR.y + c * JAR.r, JAR.z + s * JAR.r], [JAR.neck, JAR.y + c * JAR.rn, JAR.z + s * JAR.rn], [JAR.mouth, JAR.y + c * JAR.rn, JAR.z + s * JAR.rn]], ink(a === 0.35 || a > 3 ? 0.12 : 0.32));
    }
    // ---- motes drifting in the water
    for (const [mx, my, mz, ph, s] of this.motes) {
      const z = (mz - ck * 0.012 * s + 50 * WL) % WL, q = P([mx + 0.03 * Math.sin(ck * 0.3 * s + ph), my, z]), rr = clamp((4.5 / q[2]) * s, 0.5, 1.8);
      o.fillStyle = `rgba(200,215,255,${0.1 + 0.25 * s * (1 - Math.abs(z / WL - 0.5))})`; o.beginPath(); o.arc(q[0], q[1], rr, 0, 7); o.fill();
    }
    // ---- in front: the front glass, its frame, reflections, the jar's near rim
    line(o, [[-X, yF, 0], [-X, yF, TP], [X, yF, TP], [X, yF, 0], [-X, yF, 0]], ink(0.42), 1.2);
    line(o, Array.from({ length: 40 }, (_, i) => { const x = -X + (i / 39) * 2 * X; return [x, yF, wl(x)]; }), blue(0.6), 1.1);
    line(o, [[-X + 0.25, yF, TP - 0.1], [-X + 0.65, yF, TP - 0.5]], ink(0.08), 6); line(o, [[X - 0.5, yF, 0.5], [X - 0.2, yF, 0.2]], ink(0.06), 10);
    line(o, circ(JAR.mouth, JAR.rn).filter((_, i) => i < 19), ink(0.28), 1);
    // when it's inside, the jar's glass is in front of it: its near wall reads over the body
    const inJar = clamp((JAR.mouth + 0.12 - oc.p[0]) / 0.2, 0, 1);
    if (inJar > 0) {
      for (const [x, rr] of [[JAR.x1, JAR.r], [JAR.neck, JAR.rn]] as const) line(o, circ(x, rr).filter((_, i) => i >= 9 && i <= 27), ink(0.26 * inJar), 1);
      for (const a of [2.0, 2.8, 3.6]) {
        const c = Math.cos(a), s = Math.sin(a);
        line(o, [[JAR.x0, JAR.y + c * JAR.r, JAR.z + s * JAR.r], [JAR.x1, JAR.y + c * JAR.r, JAR.z + s * JAR.r], [JAR.neck, JAR.y + c * JAR.rn, JAR.z + s * JAR.rn], [JAR.mouth, JAR.y + c * JAR.rn, JAR.z + s * JAR.rn]], ink(0.2 * inJar));
      }
    }
    if (!this.card) {
      o.font = mono(10.5); o.fillStyle = ink(0.5); o.textAlign = "center";
      const a = P([-X, yF, -0.14]), b = P([X, yF, -0.14]); line(o, [[-X, yF, -0.14], [X, yF, -0.14]], ink(0.3));
      for (const q of [a, b]) { o.strokeStyle = ink(0.3); o.beginPath(); o.moveTo(q[0] - 4, q[1] + 4); o.lineTo(q[0] + 4, q[1] - 4); o.stroke(); }
      o.fillText("1 240", (a[0] + b[0]) / 2, a[1] + 14);
      const wq = P([X, yF, WL]); o.textAlign = "left"; o.strokeStyle = ink(0.4); o.beginPath(); o.moveTo(wq[0] + 8, wq[1]); o.lineTo(wq[0] + 3, wq[1] - 7); o.lineTo(wq[0] + 13, wq[1] - 7); o.closePath(); o.stroke();
      o.fillText("WL +560", wq[0] + 18, wq[1] - 1);
      const jq = P([JAR.x0 - 0.02, JAR.y, JAR.z + JAR.r + 0.1]); o.fillText("Ø 176 · DEN", jq[0], jq[1]);
    }
    // ---- sand kicked up by the jet
    for (const g of oc.grains) { const q = P(g.p), a = clamp(1 - g.life / 3.2, 0, 1); o.fillStyle = `rgba(215,212,200,${0.55 * a})`; o.beginPath(); o.arc(q[0], q[1], clamp((g.size * 5) / q[2], 0.5, 2.2), 0, 7); o.fill(); }
    // ---- the fingertip on the glass; sucker prints where an arm touches it
    if (glass) { const q = P(glass); o.strokeStyle = ink(0.8); o.lineWidth = 1; o.beginPath(); o.arc(q[0], q[1], 10, 0, 7); o.stroke(); o.fillStyle = ink(0.85); o.beginPath(); o.arc(q[0], q[1], 1.6, 0, 7); o.fill(); }
    const ta = oc.touchArm;
    if (ta && touch && ta.target) {
      const T = oc.tip(ta), dd = v3.len(v3.sub(T, ta.target));
      if (dd < 0.06) for (let i = 0; i < 4; i++) { const qq = P(ta.pts[NP - 1 - i * 2]!); o.strokeStyle = blue(0.85); o.beginPath(); o.arc(qq[0], qq[1], 3.2 - i * 0.4, 0, 7); o.stroke(); }
    }
    if (this.card) {
      if (this.readout < 0.01) return;
      if (this.insetW !== w) { this.insetW = w; this.inset = parseFloat(getComputedStyle(this.host.el).getPropertyValue("--creature-inset")) || 16; }
      o.fillStyle = ink(READOUT_ALPHA * this.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(oc.state, w - this.inset, h - 14); o.textAlign = "left";
      return;
    }
    // ---- labels where you look
    const cands: Cand[] = [];
    if (glass && !oc.retreat && this.anchors) {
      const p = P(glass), near = (q: Vec3) => Math.hypot(q[0] - p[0], q[1] - p[1]), add = (k: Key, wpt: readonly number[]) => { const q = P(wpt); cands.push([k, q, near(q)]); };
      for (const k of ["mantle", "eye", "siphon", "den"] as const) add(k, this.anchors[k]);
      let best: Cand | null = null;
      for (const a of oc.arms) { const q = P(a.pts[12]!), dd = near(q); if (!best || dd < best[2]) best = ["arm", q, dd, a.name]; }
      if (best) cands.push(best);
      let bt: Cand | null = null;
      for (const a of oc.arms) { const q = P(a.pts[NP - 4]!), dd = near(q); if (!bt || dd < bt[2]) bt = ["sucker", q, dd]; }
      if (bt) cands.push(bt);
      const a0 = oc.arms[0]!.pts[3]!, a1 = oc.arms[7]!.pts[3]!; add("web", v3.lerp(a0, a1, 0.5));
      const pp = oc.parts.filter((q) => q.state === "placed" || q.state === "floor");
      if (pp.length) { let bp: Cand | null = null; for (const q of pp) { const s = P(q.pos), dd = near(s); if (!bp || dd < bp[2]) bp = ["part", s, dd]; } if (bp) cands.push(bp); }
    }
    cands.sort((a, b) => a[2] - b[2]);
    const show = new Map(cands.filter((c) => c[2] < 0.32 * S).slice(0, 3).map((c) => [c[0], c] as const));
    const hs = this.headScreen ?? P(oc.p), placed: { l: number[]; r: number[] } = { l: [], r: [] };
    KEYS.forEach((key, idx) => {
      const shown = show.get(key);
      if (shown) this.lastLabelPos[key] = shown;
      // per-frame 0.14 at 60 Hz in the prototype
      this.labels[key] = input.reduced ? (shown ? 1 : 0) : lerp(this.labels[key], shown ? 1 : 0, follow60(0.14, input.dt));
      const a = this.labels[key];
      if (a < 0.01) return;
      const c = this.lastLabelPos[key];
      if (!c) return;
      const p = c[1];
      let dx = p[0] - hs[0], dy = p[1] - hs[1];
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (l < 4) { dx = 0.7; dy = -0.7; }
      const right = dx >= 0, ex = p[0] + dx * 40;
      let ey = p[1] + dy * 40;
      const col = placed[right ? "r" : "l"]; for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34; col.push(ey);
      const lx = ex + (right ? 26 : -26), name = key === "arm" ? `arm ${c[3]}` : NAMES[key];
      o.globalAlpha = a; o.strokeStyle = ink(0.55); o.lineWidth = 1; o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
      o.fillStyle = ink(0.95); o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill(); o.textAlign = right ? "left" : "right";
      o.font = `italic 400 17px ${fonts.serif}`; o.fillText(name, lx + (right ? 6 : -6), ey + 5);
      o.fillStyle = ink(0.45); o.font = mono(9.5); o.fillText(`03.${String(idx + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
      o.textAlign = "left"; o.globalAlpha = 1;
    });
    // ---- caption and readouts
    o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${fonts.serif}`; o.fillText("Fig. 03, Octopus artifex", 30, h - 46);
    o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MORAD LABS · SPECIMEN 03 · TANK T-1" : "MORAD LABS · SPECIMEN 03", 30, h - 26);
    const chroma = Math.round((oc.mottle.x * 0.5 + oc.cloud.x * 0.3 + oc.dark.x * 0.2) * 100);
    const out = oc.arms.filter((a) => a.mode !== "rest").length;
    const rows: [string, number, number][] = [[oc.state, 0.88, 500], [`CHROMA ${chroma}% · ${out} ARM${out === 1 ? "" : "S"} OUT`, 0.55, 400], [`COLLECTION ${oc.collection} PART${oc.collection === 1 ? "" : "S"}`, 0.55, 400]];
    o.textAlign = "right";
    if (w >= 640) rows.forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
    else rows.slice(0, 2).forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
    o.textAlign = "left";
  }

  destroy() {
    this.r?.destroy();
    this.r = null;
  }
}
