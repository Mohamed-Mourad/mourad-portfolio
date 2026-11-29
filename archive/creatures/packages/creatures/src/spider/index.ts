/*
  The robot spider (Robotics) on its workbench, ported from
  experiments/creatures/worlds/spider/index.html (Specimen). The host (engine/host.ts) owns the
  canvases, the loop, the pointer and the text governor; this owns the lab's simulation and its
  drawing. Spec: docs/design/mourad-com/06-creature-worlds.md; every change from the prototype is
  listed there ("Changed from the prototypes").

  Card mode: the camera is the prototype's compact camera framed in the band (S = band.h / 1.78,
  elevation 24°), continued up behind the text by the band projection; the lab is extended past
  every side the card can show (world.ts EXT) and darkens up the wall in the bench lamp's falloff.
  Stage mode: the prototype's stage, unchanged.
*/
import { hex } from "../engine/gl";
import type { LinesParams } from "../engine/lines";
import { DEG, M4, Spring, bandProjection, clamp, lineOrigin, follow, lerp, prng, project, ray, v3, wrapAngle, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import type { Circle, Creature, CreatureFactory, Force, Host, Input, Probe, Sample } from "../engine/types";
import { Draw2D, type CapBox } from "./draw2d";
import { Lab, type LabInput } from "./lab";
import { Renderer } from "./renderer";
import { buildScene } from "./scene";
import { BENCH, BLINK_CARD, BLINK_STAGE, BODY_REACH, SS, WY, d2 } from "./world";

/** The ramp's stops; the middle one is the accent (--robotics, the prototype's #ffd21f). */
const RAMP_STOPS = ["#2a2108", "#6e5410", null, "#ffe66e", "#fff6d2"] as const;
/** Card mode: no warm-up (prompt 05): the still is the centre pose, which centre() snaps to at mount. */
const PRIME_STEPS = 0;
/** Stage reduced motion: the prototype drew a still frame every 0.5 s and stepped its lab by that much. */
const REDUCED_STEP = 0.5;
/** The glyph wink (06, section 3): the pointer held on a letter this long starts a scan. */
const GLYPH_HOLD = 0.6;
const KEY_LIGHT = v3.norm([-0.35, -0.3, 1]);
const LVP = M4.mul(M4.ortho(-1.8, 1.8, -1.5, 1.5, 0.5, 10), M4.lookAt(v3.add([0, 0, 0.2], v3.scale(KEY_LIGHT, 5)), [0, 0, 0.2], [0, 1, 0]));

/** Card (review): the arm's wrist keeps at least this far below the band's top (band CSS px). */
const ARM_CLEAR = 16;
/**
 * The highest world z over a bench point that the band camera shows at least ARM_CLEAR px below
 * the band's top, at rest and at both parallax elevations (±3°). The band camera's vertical
 * projection does not depend on the card's width, so this is fixed for the card.
 */
function armCeiling() {
  const h = 240, S = h / 1.78, D = 6, fovy = 2 * Math.atan(h / 2 / (S * D)), ctr = [0, 0.08, 0.38];
  const cams = [-3, 0, 3].map((d) => { const el = (24 + d) * DEG, eye = v3.add(ctr, [0, -D * Math.cos(el), D * Math.sin(el)]); return M4.mul(M4.persp(fovy, 405 / h, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1])); });
  // at az = 0 the vertical projection does not depend on x either: a table over y, interpolated
  const Y0 = -1, DY = 0.01, table = Array.from({ length: 301 }, (_, i) => {
    let lo = 0, hi = 3;
    for (let k = 0; k < 20; k++) { const z = (lo + hi) / 2; if (cams.every((VP) => project(VP, [0, Y0 + i * DY, z], 405, h)[1] >= ARM_CLEAR)) lo = z; else hi = z; }
    return lo;
  });
  return (_x: number, y: number) => { const f = clamp((y - Y0) / DY, 0, 299.999), i = Math.floor(f); return lerp(table[i]!, table[i + 1]!, f - i); };
}

class SpiderWorld implements Creature {
  readonly ok: boolean;
  readonly glCanvas: HTMLCanvasElement | null;
  readonly primeSteps: number;
  private host: Host;
  private card: boolean;
  private cv: HTMLCanvasElement;
  private r: Renderer | null = null;
  private d2d: Draw2D;
  private ramp: Float32Array;
  private lab: Lab;
  private camAz = new Spring(0, 2.5, 1);
  private camEl = new Spring(0, 2.5, 1);
  private forced: Force = null;
  private light: Vec3 = [0.3, -0.8, 0.6];
  private clock = 0;
  private dt = 0;
  private S = 100;
  private VP: Mat4 = new Float32Array(16);
  private cam: Vec3 = [0, 0, 0];
  private laser: Vec3 | null = null;
  private dot: Vec2 | null = null;
  private bodyScreen: Vec2 | null = null;
  private still = 0;
  private wasInside = false;
  private ev: Pick<LabInput, "threat" | "circle" | "tapSpider" | "drop"> = {};
  private circ: { acc: number; prev: number | null; t: number } = { acc: 0, prev: null, t: 0 };
  private readout = 0;
  // the glyph wink: the letter under a still pointer, and the visit in progress
  private hold: { i: number; t: number } | null = null;
  private resized: MutationObserver;
  private visit: { i: number } | null = null;

  constructor(host: Host) {
    this.host = host;
    this.card = host.mode === "card";
    this.primeSteps = this.card ? PRIME_STEPS : 0;
    const bg = host.canvas(); this.cv = host.canvas(); const ov = host.canvas();
    this.d2d = new Draw2D(bg.getContext("2d")!, ov.getContext("2d")!, host.palette, host.fonts, this.card);
    // The wall layer is redrawn only when the camera moves; any resize of its canvas (which clears
    // it, even to the same size) asks for a redraw.
    this.resized = new MutationObserver(() => this.d2d.invalidate());
    this.resized.observe(bg, { attributes: true, attributeFilter: ["width", "height"] });
    this.ramp = new Float32Array(RAMP_STOPS.flatMap((h) => (h ? hex(h) : [...host.palette.accent])));
    const rand = prng(53);
    this.lab = new Lab(rand, this.card ? BLINK_CARD : BLINK_STAGE);
    if (this.card) this.lab.arm.ceiling = armCeiling();
    let ok = false;
    const gl = this.cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (gl) {
      try { this.r = new Renderer(gl); ok = true; } catch (error) { console.error(error); this.r = null; }
    }
    this.ok = ok;
    this.glCanvas = ok ? this.cv : null;
  }

  /** The prototype's camera, framed in the band (card: its compact camera at the band's height), then continued over the canvas. */
  private camera(input: Input) {
    const w = input.w, h = this.card ? input.band.h : input.h;
    const S = this.card ? h / 1.78 : w < 600 ? Math.min(w / 2.6, h / 2.1) : Math.min(w / 2.8, h / 1.82); this.S = S;
    const D = 6, fovy = 2 * Math.atan(h / 2 / (S * D)), az = this.camAz.x, el = (!this.card && h > w * 1.2 ? 34 : 24) * DEG + this.camEl.x;
    const ctr = [0, 0.08, this.card ? 0.38 : 0.34], eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)]);
    const band = M4.mul(M4.persp(fovy, w / h, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1]));
    return { VP: this.card ? bandProjection(band, input.h, input.band.h, input.pan, input.w) : band, cam: eye };
  }
  /** The parallax: the pointer over the canvas swings the camera ±6° and ±3°; force() overrides it. */
  private parallax(input: Input, snap: boolean, dt: number) {
    const ptr = input.inside ? input.pointer : null;
    const px = ptr ? clamp((ptr.x / input.w) * 2 - 1, -1, 1) : 0, py = ptr ? clamp((ptr.y / input.h) * 2 - 1, -1, 1) : 0;
    const f = this.forced;
    this.camAz.set(f?.az != null ? f.az * DEG : px * 6 * DEG); this.camEl.set(f?.el != null ? f.el * DEG : -py * 3 * DEG);
    if (snap || f) { this.camAz.snap(); this.camEl.snap(); } else { this.camAz.step(dt); this.camEl.step(dt); }
  }
  /** Where a canvas point lands on the bench top (null off the bench). */
  private benchAt(VP: Mat4, x: number, y: number, w: number, h: number): Vec3 | null {
    const [p0, p1] = ray(VP, x, y, w, h); if (Math.abs(p1[2] - p0[2]) < 1e-6) return null;
    const t = -p0[2] / (p1[2] - p0[2]), g = v3.lerp(p0, p1, t);
    return t > 0 && Math.abs(g[0]) < BENCH.x - 0.02 && g[1] > BENCH.yF + 0.02 && g[1] < BENCH.yB - 0.02 ? g : null;
  }
  private aimLight(laser: Vec3 | null, k: number) {
    const lt = laser ? v3.norm([laser[0] * 0.4, -0.9, 0.75]) : [0.3, -0.8, 0.6];
    this.light = v3.norm(v3.lerp(this.light, lt, k));
  }
  private project2(p: readonly number[], input: Input): Vec2 { const q = project(this.VP, p, input.w, input.h); return [q[0], q[1]]; }

  move(q: Sample, p: Sample, v: number) {
    if (Math.hypot(p.x - q.x, p.y - q.y) > 3) { this.still = 0; this.hold = null; }
    const hs = this.bodyScreen, S = this.S; if (!hs) return;
    if (v > 2400) {
      const sx = p.x - q.x, sy = p.y - q.y, L2 = sx * sx + sy * sy || 1, k = clamp(((hs[0] - q.x) * sx + (hs[1] - q.y) * sy) / L2, 0, 1);
      if (Math.hypot(q.x + sx * k - hs[0], q.y + sy * k - hs[1]) < 0.3 * S) this.ev.threat = true;
    }
    // circles drawn around the spider (the accumulator decays on the events' own time stamps)
    const a = Math.atan2(p.y - hs[1], p.x - hs[0]), rr = Math.hypot(p.x - hs[0], p.y - hs[1]), C = this.circ;
    if (rr > 0.12 * S && rr < 0.9 * S) {
      if (C.prev != null) { const da = wrapAngle(a - C.prev); C.acc = C.acc * Math.exp(-Math.max(0, p.t - C.t) / 1500) + da; }
      C.prev = a; C.t = p.t;
      if (Math.abs(C.acc) > 1.8 * Math.PI) { this.ev.circle = Math.sign(C.acc); C.acc = 0; }
    } else { C.prev = null; C.acc *= 0.5; }
  }

  press(p: Sample, input: Input) {
    if (this.card) return;
    const hs = this.bodyScreen;
    if (hs && Math.hypot(p.x - hs[0], p.y - hs[1]) < 0.22 * this.S) this.ev.tapSpider = true;
    else { const g = this.benchAt(this.VP, p.x, p.y, input.w, input.h); if (g && d2(g, this.lab.spider.p) > 0.2) this.ev.drop = [g[0], g[1]]; }
  }

  step(input: Input) {
    const { reduced } = input, lab = this.lab, sp = lab.spider;
    const ptr = input.inside ? input.pointer : null;
    if (ptr && !this.wasInside) { this.still = 0; this.hold = null; }
    this.wasInside = !!ptr;
    if (input.dt === 0) {
      // Reduced motion in a card (06, section 5): one pose, time does not advance. The camera, the
      // light and the turret go straight to the pointer (the focus point); no task changes.
      this.parallax(input, true, 0);
      const { VP, cam } = this.camera(input); this.VP = VP; this.cam = cam;
      this.laser = ptr ? this.benchAt(VP, ptr.x, ptr.y, input.w, input.h) : null;
      this.dot = this.card && ptr && !this.laser ? [ptr.x, ptr.y] : null;
      this.aimLight(this.laser, 1);
      sp.pose(this.laser);
      this.readout = input.engaged ? 1 : 0;
      this.dt = 0;
      this.bodyScreen = this.project2(sp.center(), input);
      return;
    }
    // the stage's reduced path steps the lab as the prototype did: by the half second between its frames
    const dt = !this.card && reduced ? REDUCED_STEP : input.dt, R = reduced;
    this.dt = dt;
    this.clock += reduced ? 0 : dt;
    this.parallax(input, reduced, dt);
    const { VP, cam } = this.camera(input); this.VP = VP; this.cam = cam;
    const laser = ptr ? this.benchAt(VP, ptr.x, ptr.y, input.w, input.h) : null;
    this.still = laser ? this.still + dt : 0; this.laser = laser;
    // in a card the dot rests where the pointer is when there is no bench under it (the wall, the text)
    this.dot = this.card && ptr && !laser ? [ptr.x, ptr.y] : null;
    if (this.card) {
      lab.spider.xMax = this.xMaxFor(input);
      if (input.stop) { if (this.visit) { input.text.endVisit(); this.visit = null; } this.hold = null; }
      else this.glyphBegin(input, ptr, laser, dt);
    }
    lab.update(dt, { laser, laserSpeed: input.speed, laserStill: this.still, settling: input.settling, stop: this.card && input.stop, ...this.ev }, R); this.ev = {};
    if (this.card) this.glyphRun(input);
    this.aimLight(laser, R ? 1 : 1 - Math.exp(-dt * 5));
    this.bodyScreen = this.project2(sp.center(), input);
    // the card's readout shows only while awake
    if (this.card) this.readout = lerp(this.readout, input.engaged && !input.stop ? 1 : 0, follow(8, dt));
  }

  /** The glyph wink (06, section 3): the pointer held 0.6 s on a letter of the name starts a scan of it. */
  private glyphBegin(input: Input, ptr: Sample | null, laser: Vec3 | null, dt: number) {
    const T = input.text, L = T.layout, sp = this.lab.spider;
    let over = -1;
    if (ptr && !laser && L && input.engaged && !input.reduced) for (const l of L.letters) if (ptr.x >= l.x && ptr.x <= l.x + l.w && ptr.y >= l.y && ptr.y <= l.y + l.h) { over = l.i; break; }
    if (over < 0) this.hold = null;
    else if (this.hold && this.hold.i === over) this.hold.t += dt;
    else this.hold = { i: over, t: 0 };
    if (this.visit || !L || !this.hold || this.hold.t < GLYPH_HOLD || !T.canVisit || !sp.canGlyph()) return;
    const letter = L.letters.find((l) => l.i === this.hold!.i); if (!letter) return;
    if (!T.beginVisit("scan")) return;
    // the letter's point on the wall behind it, for the turret to turn up to
    const [p0, p1] = ray(this.VP, letter.x + letter.w / 2, letter.y + letter.h / 2, input.w, input.h), dy = p1[1] - p0[1];
    const at: Vec3 = Math.abs(dy) > 1e-9 ? v3.lerp(p0, p1, (WY - p0[1]) / dy) : [0, WY, 2];
    sp.startGlyph(this.lab, at, `GLYPH ‘${letter.char}’`, letter.i);
    this.visit = { i: letter.i };
    this.hold = null;
  }
  private glyphRun(input: Input) {
    const T = input.text, sp = this.lab.spider, v = this.visit; if (!v) return;
    if (sp.task.kind === "glyph" && T.mustLeave) sp.endGlyph(this.lab);
    if (sp.task.kind !== "glyph") { T.endVisit(); this.visit = null; return; }
    if (sp.task.phase === "scan") T.light(v.i, 1);
  }

  draw(input: Input) {
    const r = this.r; if (!r) return;
    const { w, h, dpr } = input, lab = this.lab, sp = lab.spider, { palette } = this.host;
    // the camera for this canvas size (it may have been resized since the last step)
    const { VP, cam } = this.camera(input); this.VP = VP; this.cam = cam;
    const { items, anchors } = buildScene(lab, this.card);
    const lines: LinesParams = { spacing: (this.card ? 2.4 : 2.6) * dpr, bloom: 0.4, bloomLod: this.card ? 2.6 : 3.4, origin: this.card ? lineOrigin(input.w, dpr) : 0, ink: palette.ink, bg: palette.ground, ramp: this.ramp, caps: input.caps };
    r.draw({ VP: this.VP, cam: this.cam, items, light: this.light, key: KEY_LIGHT, LVP, clock: this.clock, fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)), fall: this.card }, this.cv, lines);
    const letter = this.visit && sp.task.kind === "glyph" && sp.task.phase === "scan" ? input.text.layout?.letters.find((l) => l.i === this.visit!.i) : null;
    this.d2d.draw(lab, {
      w, h, dpr, VP: this.VP, S: this.S, dt: this.dt, reduced: input.reduced, laser: this.laser, dot: this.dot, anchors,
      bodyScreen: this.bodyScreen ?? this.project2(sp.center(), input),
      glyph: letter ? { box: letter, k: sp.scan } : null,
      readout: this.readout, pad: w < 400 ? 16 : 24, caps: this.capBoxes(input),
    }, this.clock);
  }

  /** The text limiter's boxes (device px, GL convention) back in canvas CSS px, for the 2D layer. */
  private capBoxes(input: Input): CapBox[] {
    const c = input.caps; if (!c) return [];
    const d = input.dpr, H = Math.round(input.h * d), out: CapBox[] = [];
    for (let i = 0; i < c.count; i++) { const b = c.boxes; out.push({ x0: b[i * 4]! / d, y0: (H - b[i * 4 + 3]!) / d, x1: b[i * 4 + 2]! / d, y1: (H - b[i * 4 + 1]!) / d, cap: c.caps[i]!, soft: c.soft / d }); }
    return out;
  }

  settled(input: Input) {
    if (input.reduced) return true;
    const sp = this.lab.spider;
    return sp.task.kind === "idle" && !sp.estop && !sp.dance && !sp.legs.some((L) => L.step) && Math.hypot(sp.v[0], sp.v[1]) < 0.02 && !this.lab.arm.job && this.readout < 0.01;
  }

  focusPoint(input: Input) {
    // the laser on whichever machine (DC motor, breadboard, hand-off pad, dock) is nearest the spider, on the bench top under it
    const { VP } = this.camera(input), P = this.lab.focusPoi(), q = project(VP, [P.at[0], P.at[1], 0], input.w, input.h);
    return { x: q[0], y: q[1] };
  }

  /** Every part of the spider as drawn with input.pan (prompt 05): body, turret, every leg joint to its foot pad, the palps, a carried LED. */
  footprint(input: Input): Circle[] {
    const sp = this.lab.spider, caps = sp.caps; if (!caps) return [];
    const { VP } = this.camera(input), out: Circle[] = [], k = this.S * 6;
    const add = (p: readonly number[], r: number) => { const q = project(VP, p, input.w, input.h); if (q[2] > 0) out.push({ x: q[0], y: q[1], r: (r * k) / q[2] }); };
    for (const [p, q, r] of caps) { add(p, r + 0.01 * SS); if (p !== q) { add(q, r + 0.01 * SS); add(v3.lerp(p, q, 0.5), r + 0.01 * SS); } }
    for (const [B0, K, E] of sp.palpJoints(sp.axes(), sp.center())) { add(B0, 0.012 * SS); add(K, 0.012 * SS); add(E, 0.01 * SS); }
    if (sp.carry) add(sp.carry.pos, 0.04);
    return out;
  }

  /**
   * Card (prompt 05): the furthest |x| the spider's centre may go and still be framed whole: its
   * reach (BODY_REACH) at the bench front, where it is nearest the camera, inside the card at the
   * frame follow's largest pan less its margin, at either parallax azimuth. Fixed per card width.
   */
  private xMaxW = -1;
  private xMaxV = Infinity;
  private xMaxFor(input: Input) {
    if (input.w === this.xMaxW) return this.xMaxV;
    const h = input.band.h, S = h / 1.78, D = 6, fovy = 2 * Math.atan(h / 2 / (S * D)), ctr = [0, 0.08, 0.38], w = input.w;
    const limit = w / 2 + input.frame.maxPan.x - input.frame.margin - 6;
    const cams = [-6, 6].map((az) => { const a = az * DEG, el = 24 * DEG, eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(a), -D * Math.cos(el) * Math.cos(a), D * Math.sin(el)]); return M4.mul(M4.persp(fovy, w / h, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1])); });
    const fits = (x: number) => cams.every((VP) => [BENCH.yF + 0.04, BENCH.yB - 0.04].every((y) => project(VP, [x + BODY_REACH, y, 0], w, h)[0] - w / 2 <= limit));
    let lo = 0, hi = 3; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
    this.xMaxW = w; this.xMaxV = lo;
    return lo;
  }

  /** Card (prompt 05): the centre pose, at once: the still, the mount state and a stop's cut. */
  centre(input: Input) {
    this.lab.spider.xMax = this.card ? this.xMaxFor(input) : Infinity;
    this.lab.centre();
    this.camAz.set(0); this.camEl.set(0); this.camAz.snap(); this.camEl.snap();
    this.light = v3.norm([0.3, -0.8, 0.6]);
    this.readout = 0; this.still = 0; this.hold = null; this.laser = null; this.dot = null; this.dt = 0; this.ev = {};
    if (this.visit) { input.text.endVisit(); this.visit = null; }
    const { VP, cam } = this.camera(input); this.VP = VP; this.cam = cam;
    this.bodyScreen = this.project2(this.lab.spider.center(), input);
  }

  /** Card (prompt 05): a stop has brought it to the centre pose and nothing of it, the arm or the bench moves. */
  atCentre() {
    const dl = v3.len(v3.sub(this.light, v3.norm([0.3, -0.8, 0.6])));
    return this.lab.atRest() && this.readout < 0.01 && this.camAz.settled(1e-3) && this.camEl.settled(1e-3) && dl < 1e-3;
  }

  probe(input: Input): Probe | null {
    const top = this.card ? input.band.top : 0, sp = this.lab.spider;
    const { VP } = this.camera(input), P = (p: readonly number[]) => project(VP, p, input.w, input.h);
    const body = P(sp.center()), motor = P([1.02, -0.12, 0.12]);
    return { S: this.S, w: input.w, h: this.card ? input.band.h : input.h, body: [body[0], body[1] - top], motor: [motor[0], motor[1] - top] };
  }

  force(f: Force) { this.forced = f; if (!f) { this.camAz.set(0); this.camEl.set(0); } }

  destroy() {
    this.resized.disconnect();
    this.r?.dispose();
    this.r = null;
  }
}

const factory: CreatureFactory = (host) => new SpiderWorld(host);
export default factory;
