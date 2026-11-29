/*
  Specimen 03, the octopus (Labs), on the deep seabed. A port of the world prototype
  experiments/creatures/worlds/octopus/index.html: the Specimen class's camera, lantern, input
  and drawing, split into step() and draw(). Stage mode is the prototype's #stage; card mode its
  compact #slot, with the changes in docs/design/mourad-com/06-creature-worlds.md:
  - the camera is framed in the band (S = band height / 1.2, elevation 14°, the compact follow
    clamps) and continues up behind the text through the band projection;
  - the world is opaque to the card's edges and dark under the text (draw2d.ts, renderer.ts);
  - no presses; the lantern lights the name's letters it passes; the body keeps under the band's
    top outside a visit; touch sleep sends it home to its jar;
  - the state readout only while engaged, at the card's padding.
  Files: world.ts (the deep), octopus.ts, crab.ts, renderer.ts (WebGL), draw2d.ts (2D layers).
*/
import { hex } from "../engine/gl";
import { WARM } from "../engine/host";
import { DEG, M4, Spring, bandProjection, clamp, lineOrigin, lerp, follow, prng, project, ray, sstep, v3, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import type { Circle, Creature, CreatureFactory, Force, Host, Input, Probe, Sample } from "../engine/types";
import { Crab } from "./crab";
import { KEYS, annotate, type LabelState, type Snow } from "./draw2d";
import { CENTRE, NP, OCTOPUS_RANDS, Octopus, armR, type OInput } from "./octopus";
import { Renderer, buildArms, type Item } from "./renderer";
import { BOUND, JAR, NEAR_ROCKS, OS, ROCKS, UP, frame, ground, jarAt, jarLocal, makeWorms, rockPt, translate, type Worm } from "./world";

const RAMP_HEX = ["#0a1330", "#1a3a8f", "#2f6bff", "#8ab0ff", "#eaf1ff"];
const D = 6;
/** Card: the camera follow's rate (rad/s): the prototype's 0.9, a little quicker so the frame keeps the animal in a narrow card; quicker still while it goes to the centre on Stop. */
const FOLLOW_W = 1.4, FOLLOW_STOP = 5, FOLLOW_REST = 12;
/** Card: the follow's top speeds, x and y (units/s): the world prototype's own camera maxima, measured over 5 minutes of roaming with jets at ?fixed. */
const CAM_VMAX = [0.371, 0.158];
/** Card frame: room kept for the frame's own easing, px. */
const FRAME_SLACK = 16;
/** Card frame: how far below its centre the dome and the arm roots reach, px. */
const DOME_REACH = 60;
/** A sitting body's height above the sand (the octopus's SIT_Z). */
const SIT = 0.13 * OS;
/** Card: the world's light falls off between these heights above the seabed (06 section 1: dark under the text). */
const HEIGHT = [0.55, 1.05];
/** Card: the lantern may rise this high (the prototype held it at 1.5), so it can pass over the name. */
const LAMP_TOP_CARD = 3;
/** Card: the deep water's faint engraving (06 section 1): tone near the seabed, tone high up, coverage, on. Far things fog into it. */
const WATER_LINES = [0.07, 0.05, 0.35, 1];
/** Card clarity (founder review: Labs read murky): skin lift, unused, the jar's glaze catching the light from above, on. */
const CLEAR = [0.14, 0, 0.35, 1];
/** Card: the rocks a step darker than the prototype's 0.42, so the animal is the clearest thing in the band. */
const ROCK_TONE_CARD = 0.36;

const params = typeof location === "undefined" ? new URLSearchParams() : new URLSearchParams(location.search);
/** Test hooks (the prototype's): the lantern held at a point (stage fractions; band fractions in a card), a startle and a trip home before the warm-up ends. */
const LAMP_Q = params.get("lamp");
const THREAT_Q = params.has("threat") ? Number(params.get("threat")) : null;
const HOME_Q = params.has("home") ? Number(params.get("home")) : null;

const createOctopus: CreatureFactory = (host: Host): Creature => new OctopusCreature(host);
export default createOctopus;

class OctopusCreature implements Creature {
  readonly ok: boolean = false;
  readonly glCanvas: HTMLCanvasElement | null = null;
  readonly primeSteps: number;
  private host: Host;
  private card: boolean;
  private o: CanvasRenderingContext2D;
  private ob: CanvasRenderingContext2D;
  private cv: HTMLCanvasElement;
  private r: Renderer | null = null;
  private rand: () => number;
  private oc: Octopus;
  private crab: Crab;
  private worms: Worm[] = makeWorms();
  private snow: Snow;
  private camAz = new Spring(0, 2.5, 1);
  private camEl = new Spring(0, 2.5, 1);
  private camX = new Spring(-0.4, 0.9, 1);
  private camY = new Spring(0.1, 0.9, 1);
  private light: Vec3 = [-0.4, -0.7, 0.75];
  private lampK = new Spring(0, 5, 1);
  private lampP: Vec3 | null = null;
  private lamp: Vec3 | null = null;
  private stillT = 0;
  private sparkAcc = 0;
  private ev: { tapBody?: boolean; threat?: boolean; drop?: Vec2 } = {};
  private labels: LabelState = { alpha: Object.fromEntries(KEYS.map((k) => [k, 0])) as LabelState["alpha"], last: {} };
  private clock = 0;
  private S = 100;
  private ctr: Vec3 = [0, 0, 0];
  private VP: Mat4 | null = null;
  private cam: Vec3 = [0, 0, 0];
  private headScreen: Vec3 = [0, 0, 1];
  private crabScreen: Vec3 = [0, 0, 1];
  private readout = 0;
  private forced: Force = null;
  private steps = 0;
  private warmSteps: number;
  private settlingSent = false;


  constructor(host: Host) {
    this.host = host;
    this.card = host.mode === "card";
    const bg = host.canvas();
    this.cv = host.canvas();
    const ov = host.canvas();
    this.o = ov.getContext("2d")!;
    this.ob = bg.getContext("2d")!;
    // The prototype has one `rand` stream, used first by the stage's octopus (43 calls) and then
    // the card's. Each instance has its own stream with the prototype's seed; the card burns the
    // stage's calls, so it starts from the prototype card's arms and shells.
    this.rand = prng(53);
    if (this.card) for (let i = 0; i < OCTOPUS_RANDS; i++) this.rand();
    this.oc = new Octopus(this.rand);
    this.crab = new Crab(this.rand);
    // The snow has its own stream, so drawing never changes the simulation.
    const sr = prng(53);
    this.snow = Array.from({ length: this.card ? 70 : 130 }, () => [sr() * 5 - 2.5, -0.9 + sr() * 3.2, sr() * 1.7, sr() * 6.28, 0.3 + sr() * 0.7]);
    // The still is the centre pose (06, after founder review): no warm-up after centre().
    this.primeSteps = 0;
    this.warmSteps = Math.round(WARM * 60);
    this.oc.crabSpot = this.crab.hideSpot(CENTRE, [0.7, 0.05]) ?? [1.2, 0.35];
    // A card is born in its centre pose (the still), so even a frame drawn before the host's centre() shows it.
    if (this.card) this.centreState();

    const gl = this.cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const ramp = RAMP_HEX.map((h, i) => (i === 2 ? host.palette.accent : hex(h)));
    try {
      this.r = new Renderer(gl, this.cv, host.palette.ink, new Float32Array(ramp.flat()));
    } catch (error) {
      console.error(error);
      this.r = null;
      return;
    }
    this.ok = true;
    this.glCanvas = this.cv;
  }

  // ---------------------------------------------------------------- camera and projection
  /** The band's camera (the prototype's camera() at the band's size), then the band projection onto the whole canvas. */
  private camera(input: Input, pan = true) {
    const w = input.w, bh = input.band.h;
    const S = this.card ? bh / 1.2 : w < 600 ? Math.min(w / 2.0, bh / 1.7) : Math.min(w / 2.6, bh / 1.5);
    this.S = S;
    const fovy = 2 * Math.atan(bh / 2 / (S * D)), az = this.camAz.x, el = (!this.card && bh > w * 1.2 ? 24 : 14) * DEG + this.camEl.x; // tall screens look down at the seabed
    const ctr: Vec3 = [this.camX.x, this.camY.x, this.card ? 0.36 : 0.46], eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)]);
    this.ctr = ctr;
    const band = M4.mul(M4.persp(fovy, w / bh, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1]));
    // card: the frame follow's lens shift (the host moves it between step and draw, so this is computed from each input)
    return { VP: this.card && pan ? bandProjection(band, input.h, bh, input.pan, input.w) : bandProjection(band, input.h, bh), cam: eye, S };
  }
  private view(input: Input) {
    const c = this.camera(input);
    this.VP = c.VP; this.cam = c.cam;
    return c.VP;
  }
  // where a screen point meets the sand
  private seabedAt(VP: Mat4, x: number, y: number, w: number, h: number): Vec3 | null {
    const [p0, p1] = ray(VP, x, y, w, h), at = (t: number) => v3.lerp(p0, p1, t), above = (q: Vec3) => q[2] > ground(q[0], q[1]);
    let lo = 0, hi = 0.5;
    if (above(at(hi))) { hi = 1; if (above(at(hi))) return null; }
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (above(at(m))) lo = m; else hi = m; }
    return at(hi);
  }
  // the lantern: in the water at about the animal's depth, or just above the sand if you point at it
  private lampAt(VP: Mat4, x: number, y: number, w: number, h: number): Vec3 {
    const [p0, p1] = ray(VP, x, y, w, h), yl = clamp(this.oc.p[1] - 0.4, -0.45, 0.55), t = (yl - p0[1]) / (p1[1] - p0[1]);
    let g = v3.lerp(p0, p1, t);
    if (g[2] < ground(g[0], g[1]) + 0.07) { const s = this.seabedAt(VP, x, y, w, h); if (s) g = [s[0], s[1], ground(s[0], s[1]) + 0.07]; }
    // stage: in the water (the prototype's 1.5); card: high enough to pass over the name (06 section 3)
    g[2] = Math.min(g[2], this.card ? LAMP_TOP_CARD : 1.5);
    return g;
  }
  /** The pointer driving the lantern: the real one (or the focus point), or ?lamp= held. */
  private pointerOf(input: Input): { x: number; y: number } | null {
    if (input.stop) return null;
    if (LAMP_Q) {
      const [fx = 0.5, fy = 0.5] = LAMP_Q.split(",").map(Number);
      return { x: fx * input.w, y: input.band.top + fy * input.band.h };
    }
    return input.pointer && input.inside ? input.pointer : null;
  }
  /** The line the body keeps under outside a visit: the band's top, or the subdomain row's foot when a short card puts the row lower (06 section 3: never covered). */
  private ceiling(input: Input) {
    const L = input.text.layout, c = input.text.ceiling;
    return L ? Math.max(c, L.host.y + L.host.h + 4) : c;
  }
  /** The highest the body may be at its place, so its dome stays under the band's top (06 section 3). */
  private zMax(VP: Mat4, input: Input, dy = 0, up = 0.44) {
    const ceil = this.ceiling(input);
    if (!this.card || !Number.isFinite(ceil) || input.text.visiting) return Infinity;
    const x = this.oc.p[0], y = this.oc.p[1] + dy, top = (z: number) => project(VP, [x, y, z + up], input.w, input.h)[1], lim = ceil + 6;
    let lo = 0, hi = 4;
    if (top(hi) > lim) return Infinity;
    if (top(lo) < lim) return 0;
    for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (top(m) > lim) lo = m; else hi = m; }
    return lo;
  }

  // ---------------------------------------------------------------- input
  move(q: Sample, p: Sample, v: number) {
    const hs = this.headScreen;
    if (v > 2400) {
      const sx = p.x - q.x, sy = p.y - q.y, L2 = sx * sx + sy * sy || 1, k = clamp(((hs[0] - q.x) * sx + (hs[1] - q.y) * sy) / L2, 0, 1);
      if (Math.hypot(q.x + sx * k - hs[0], q.y + sy * k - hs[1]) < 0.35 * this.S) this.ev.threat = true;
    }
    // the water lights up where the lantern is swept through it: plankton that glow when disturbed
    if (v > 260 && this.lampP) {
      this.sparkAcc += Math.min(4, v / 600);
      while (this.sparkAcc > 1) { this.sparkAcc--; this.oc.spark(this.lampP, 1, 0.05); }
    }
  }
  press(p: Sample, input: Input) {
    if (this.card) return;
    const hs = this.headScreen, cs = this.crabScreen, crab = this.crab;
    if (Math.hypot(p.x - hs[0], p.y - hs[1]) < 0.3 * this.S) this.ev.tapBody = true;
    else if (Math.hypot(p.x - cs[0], p.y - cs[1]) < Math.max(22, 0.14 * this.S)) { crab.flee(this.oc.p, crab.t); this.oc.spark([crab.p[0], crab.p[1], crab.z() + 0.03], 8, 0.06); }
    else {
      const g = this.VP && this.seabedAt(this.VP, p.x, p.y, input.w, input.h);
      if (g && g[1] < 1.15 && g[1] > -0.6) {
        const x = clamp(g[0], BOUND.x0 + 0.1, BOUND.x1 - 0.1), y = clamp(g[1], -0.45, 1.0), J = jarLocal([x, y, 0.05]);
        if (!(J.s > -0.1 && J.s < JAR.L && J.rl < JAR.R + 0.08) && !NEAR_ROCKS.some(([c, s]) => Math.hypot((x - c[0]) / (s[0] + 0.03), (y - c[1]) / (s[1] + 0.03)) < 1)) this.ev.drop = [x, y];
      }
    }
  }
  focusPoint(input: Input) {
    const VP = this.view(input), h = project(VP, this.oc.frameB().bc, input.w, input.h);
    return { x: h[0] + 0.35 * this.S, y: h[1] - 0.25 * this.S };
  }

  // ---------------------------------------------------------------- simulation
  step(input: Input) {
    const { dt, w, h, reduced: R } = input, oc = this.oc, crab = this.crab;
    const index = dt > 0 ? this.steps++ : -1;
    if (!R) this.clock += dt;
    const ptr = this.pointerOf(input);
    const px = ptr ? clamp((ptr.x / w) * 2 - 1, -1, 1) : 0, py = ptr ? clamp(((ptr.y - input.band.top) / input.band.h) * 2 - 1, -1, 1) : 0;
    this.camAz.set(px * 6 * DEG); this.camEl.set(-py * 3 * DEG);
    // the view drifts after the animal, a little behind it
    // stopping: the view heads home at once (at the prototype camera's top speed), and closes the last of the way briskly once it rests
    const [fx, fy] = this.followOf(this.card && input.stop ? CENTRE : oc.p);
    const fw = !this.card ? 0.9 : input.stop ? (oc.resting ? FOLLOW_REST : FOLLOW_STOP) : FOLLOW_W;
    this.camX.set(fx, fw); this.camY.set(fy, fw);
    const F = this.forced;
    if (F?.az != null) this.camAz.set(F.az * DEG);
    if (F?.el != null) this.camEl.set(F.el * DEG);
    if (F?.cx != null) this.camX.set(F.cx);
    if (F?.cy != null) this.camY.set(F.cy);
    // the end of the warm-up shows the view where it wants to be (the prototype snaps after ?warm); a forced value is held exactly
    const snap = R || dt === 0 || index === this.warmSteps - 1;
    const held = [F?.az != null, F?.el != null, F?.cx != null, F?.cy != null];
    const was = [this.camX.x, this.camY.x];
    [this.camAz, this.camEl, this.camX, this.camY].forEach((s, i) => { if (snap || held[i]) s.snap(); else s.step(dt); });
    // card: the follow never moves faster than the prototype's own camera ever does (its measured maxima at ?fixed)
    if (this.card && !snap) [this.camX, this.camY].forEach((s, i) => { const c = CAM_VMAX[i]! * dt, w0 = was[i]!; if (!held[i + 2] && Math.abs(s.x - w0) > c) { s.x = w0 + Math.sign(s.x - w0) * c; s.v = Math.sign(s.v) * Math.min(Math.abs(s.v), CAM_VMAX[i]!); } });
    const { VP, cam } = this.camera(input);
    this.VP = VP; this.cam = cam;
    const lamp = ptr ? this.lampAt(VP, ptr.x, ptr.y, w, h) : null;
    this.lamp = lamp;
    if (lamp) this.lampP = this.lampP && !R ? v3.lerp(this.lampP, lamp, follow(18, dt)) : lamp;
    this.lampK.set(lamp ? 1 : 0);
    if (R) this.lampK.snap(); else this.lampK.step(dt);
    this.stillT = lamp && input.speed < 160 ? this.stillT + dt : 0;
    // the card's readout shows only while engaged, fading at 1 − e^(−8t)
    if (this.card) { const to = input.engaged ? 1 : 0; this.readout = R ? to : lerp(this.readout, to, follow(8, dt)); }
    // touch sleep: home to the jar, and stay there
    if (input.settling && !this.settlingSent) oc.goHome();
    this.settlingSent = input.settling;
    if (dt > 0 || R) {
      const lampIn = lamp ? this.lampP : null, ls = lampIn ? project(VP, lampIn, w, h) : null;
      const frame = this.card && !this.forced ? this.frameFor(input) : null;
      const inp: OInput = {
        lamp: lampIn, lampSpeed: input.speed, still: this.stillT, ...this.ev,
        threat: this.ev.threat || index === this.warmSteps - Math.round((THREAT_Q ?? -1e9) * 60),
        zMax: this.zMax(VP, input), armTop: Math.min(this.zMax(VP, input, 0, 0), this.zMax(VP, input, 1, 0)), leave: input.text.mustLeave, hold: input.settling,
        touchOk: !ls || !this.card || !Number.isFinite(this.ceiling(input)) || ls[1] > this.ceiling(input),
        stop: this.card && input.stop, box: frame?.box, wall: frame?.wall,
      };
      // reduced motion: snap the pose to the input; dt = 0 in a card does it without advancing time
      const n = R && dt === 0 ? 4 : 1;
      for (let i = 0; i < n; i++) { oc.update(dt, i ? { ...inp, threat: false, tapBody: false, drop: undefined } : inp, R, crab); crab.update(dt, oc, lampIn, R); }
      this.ev = {};
      if (HOME_Q != null && index === this.warmSteps - Math.round(HOME_Q * 60)) { oc.endProbe(); oc.roam = null; oc.den = { phase: "go", t0: oc.t, fast: false, hide: { kind: "jar" } }; }
      // tube worms snap shut when the light, an arm or the crab comes close, and open again slowly
      const ct: Vec3 = [crab.p[0], crab.p[1], crab.z()];
      for (const wm of this.worms) {
        const near = (q: readonly number[] | null, r: number) => !!q && v3.len(v3.sub(q, wm.p)) < r;
        // stop: the worms open and stay open
        if (input.stop && this.card) wm.shutT = -9;
        else if (near(lampIn, 0.3) || near(oc.p, 0.42) || oc.arms.some((a) => near(oc.tip(a), 0.2)) || near(ct, 0.14)) wm.shutT = oc.t;
        const open = oc.t - wm.shutT > 2.6;
        wm.open.set(open ? 1 : 0, open ? 2.2 : 30);
        if (R || (oc.resting && input.stop)) wm.open.snap(); else wm.open.step(dt);
      }
    }
    this.headScreen = project(VP, oc.frameB().bc, w, h);
    this.crabScreen = project(VP, [crab.p[0], crab.p[1], crab.z()], w, h);

    // the wink (06 section 3): the lantern lights the letters it passes, as it lights the seabed
    const layout = input.text.layout;
    if (this.card && layout && !R && this.lampP && this.lampK.x > 0.01) {
      const c = project(VP, this.lampP, w, h);
      for (const l of layout.letters) {
        const dd = Math.hypot(l.x + l.w / 2 - c[0], l.y + l.h / 2 - c[1]);
        if (dd >= 0.42 * this.S) continue;
        const ld = dd / this.S, k = ((this.lampK.x * 1.25) / (1 + ld * ld * 7)) * (1 - sstep(0.3, 0.42, ld));
        input.text.light(l.i, Math.min(1, k));
      }
    }
  }

  /** The camera follow's target for a body at p (the prototype's: compact clamps in a card). */
  private followOf(p: readonly number[]): [number, number] {
    return this.card ? [clamp(p[0]! * 0.85, -1.05, 1.2), clamp(p[1]! * 0.4, -0.1, 0.45)] : [clamp(p[0]! * 0.6, -0.75, 0.9), clamp(p[1]! * 0.25, 0, 0.3)];
  }
  /**
   * The card's frame (06, after founder review: no part of it ever leaves the card). From the
   * band camera without the pan, and the frame's reach (maxPan): `box` is where the body may be so
   * the frame can still show all of it (its footprint's reach about it is measured each step);
   * `wall` keeps each arm point within half a card of the body and above the card's foot.
   */
  private frameFor(input: Input) {
    const { VP: V } = this.camera(input, false), { w, h } = input, m = input.frame.margin, P = input.frame.maxPan, oc = this.oc;
    const sx = (x: number, y: number, z: number) => { const X = V[0]! * x + V[4]! * y + V[8]! * z + V[12]!, W = V[3]! * x + V[7]! * y + V[11]! * z + V[15]!; return ((X / W) * 0.5 + 0.5) * w; };
    const sy = (x: number, y: number, z: number) => { const Y = V[1]! * x + V[5]! * y + V[9]! * z + V[13]!, W = V[3]! * x + V[7]! * y + V[11]! * z + V[15]!; return (1 - ((Y / W) * 0.5 + 0.5)) * h; };
    // the animal's reach about its body: the arms are walled to half a card about it (below), the dome reaches ~60 px down
    const half = (w - 2 * m) / 2 - 6, reach = half + 4, sLo = m + reach - P.x + FRAME_SLACK, sHi = w - m - reach + P.x - FRAME_SLACK, yLim = h - m - FRAME_SLACK - DOME_REACH;
    // the line its dome keeps under (a short card can put the subdomain row inside the band): the furthest back a sitting body still fits
    const ceil = this.ceiling(input) + 6;
    const box = (y: number, z: number) => {
      const a = sx(0, y, z), b = sx(1, y, z) - a, x0 = (sLo - a) / b, x1 = (sHi - a) / b, xm = (x0 + x1) / 2;
      // the nearest y whose screen height is above the limit (bisection: screen y falls as y grows)
      let lo = -2, hi = 2.5, y0 = lo, y1 = 2.5;
      if (sy(xm, lo, z) > yLim) {
        for (let i = 0; i < 12; i++) { const md = (lo + hi) / 2; if (sy(xm, md, z) > yLim) lo = md; else hi = md; }
        y0 = hi;
      }
      const top = (yy: number) => sy(xm, yy, ground(xm, yy) + SIT + 0.44) + input.pan.y;
      if (Number.isFinite(ceil) && top(y1) < ceil) {
        lo = y0; hi = 2.5;
        if (top(lo) < ceil) y1 = lo;
        else { for (let i = 0; i < 12; i++) { const md = (lo + hi) / 2; if (top(md) >= ceil) lo = md; else hi = md; } y1 = lo; }
      }
      return { x0, x1, y0, y1 };
    };
    const bc = oc.frameB().bc, sb = sx(bc[0], bc[1], bc[2]), kx = sx(bc[0] + 1, bc[1], bc[2]) - sb, ky = sy(bc[0], bc[1] + 0.1, bc[2]) - sy(bc[0], bc[1], bc[2]);
    // below: within the card without the frame's vertical follow, which would lift the animal toward the text
    const xl = sb - half, xr = sb + half, yMax = h - m - 4;
    const wall = (p: Vec3, r: number) => {
      const W = V[3]! * p[0] + V[7]! * p[1] + V[11]! * p[2] + V[15]!, rp = (r * this.S * D) / W;
      const x = ((((V[0]! * p[0] + V[4]! * p[1] + V[8]! * p[2] + V[12]!) / W) * 0.5 + 0.5) * w);
      if (x + rp > xr) p[0] -= (x + rp - xr) / kx; else if (x - rp < xl) p[0] += (xl - (x - rp)) / kx;
      const y = (1 - (((V[1]! * p[0] + V[5]! * p[1] + V[9]! * p[2] + V[13]!) / W) * 0.5 + 0.5)) * h;
      if (y + rp > yMax && ky < 0) p[1] += ((y + rp - yMax) / -ky) * 0.1;
    };
    return { box, wall };
  }

  // ---------------------------------------------------------------- the centre pose and the stop (06, after founder review)
  /** The centre pose, without a frame to project into. */
  private centreState() {
    const oc = this.oc;
    oc.centre(this.crab);
    for (const wm of this.worms) { wm.shutT = -9; wm.open.target = wm.open.x = 1; wm.open.v = 0; }
    const [fx, fy] = this.followOf(oc.p);
    this.camX.target = this.camX.x = fx; this.camY.target = this.camY.x = fy; this.camAz.target = this.camAz.x = 0; this.camEl.target = this.camEl.x = 0;
    for (const s of [this.camX, this.camY, this.camAz, this.camEl, this.lampK]) s.v = 0;
    this.lampK.target = this.lampK.x = 0; this.lampP = null; this.lamp = null; this.stillT = 0; this.readout = 0; this.ev = {}; this.sparkAcc = 0;
  }
  centre(input: Input) {
    const oc = this.oc;
    this.centreState();
    const VP = this.view(input);
    this.headScreen = project(VP, oc.frameB().bc, input.w, input.h);
    this.crabScreen = project(VP, [this.crab.p[0], this.crab.p[1], this.crab.z()], input.w, input.h);
  }
  atCentre(input: Input) {
    if (!this.oc.resting) return false;
    const [fx, fy] = this.followOf(this.oc.p), near = (s: Spring, t: number) => Math.abs(s.x - t) < 1e-3 && Math.abs(s.v) < 5e-3;
    if (!near(this.camX, fx) || !near(this.camY, fy) || !near(this.camAz, 0) || !near(this.camEl, 0) || this.lampK.x > 0.005 || this.readout > 0.01) return false;
    // exactly the centre pose from here on
    this.centre(input);
    return true;
  }

  settled(input: Input) {
    if (input.reduced) return true;
    return this.oc.home;
  }

  // ---------------------------------------------------------------- the governor and the scripts
  footprint(input: Input): Circle[] {
    if (!this.card) return [];
    return this.circles(this.view(input), input);
  }
  /** Every part of it: the dome at its widest, the eyes, every other point of each arm and its tip, a shell it carries. */
  private circles(VP: Mat4, input: Input): Circle[] {
    const { w, h } = input, oc = this.oc, Fc = this.S * D, out: Circle[] = [];
    const add = (p: readonly number[], r: number) => { const c = project(VP, p, w, h); if (c[2] > 0) out.push({ x: c[0], y: c[1], r: Math.max(2, (r * Fc) / c[2]) }); };
    const B = oc.frameB();
    add(B.bc, 0.19 * OS);
    for (const s of [-1, 1]) add(v3.add(B.bc, v3.add(v3.scale(B.r, s * 0.062 * OS), v3.scale(B.f, 0.118 * OS))), 0.05 * OS);
    for (const a of oc.arms) for (let k = 0; k < NP; k += k >= NP - 3 ? 1 : 2) { const p = a.pts[k]; if (p) add(p, armR(k / (NP - 1)) + 0.012); }
    for (const p of oc.parts) if (p.state === "held") add(p.pos, 0.06 * p.size);
    return out;
  }
  probe(input: Input): Probe | null {
    if (!this.VP) return null;
    const VP = this.VP, { w, h } = input, top = input.band.top, P = (p: readonly number[]): [number, number] => { const c = project(VP, p, w, h); return [c[0], c[1] - top]; };
    const crab = this.crab, worm = rockPt(0, [0.1, -0.5, 0.85]).p;
    return { S: this.S, w, h: input.band.h, body: P(this.oc.frameB().bc), crab: P([crab.p[0], crab.p[1], crab.z()]), worm: P([worm[0], worm[1], worm[2] + 0.06]) };
  }
  force(f: Force) { this.forced = f; }

  // ---------------------------------------------------------------- drawing
  draw(input: Input) {
    const r = this.r;
    if (!r) return;
    const { w, h, dpr } = input, oc = this.oc, crab = this.crab, VP = this.view(input), cam = this.cam, S = this.S;
    // the scene
    const B = oc.frameB(), { f, r: rr, bc } = B, mAxis = B.m, bth = oc.breath.x * Math.sin(oc.t * 2 * Math.PI * 0.3) * 0.5 + (0.35 - oc.contract) * 0.9, br = 1 + 0.04 * bth, sq = oc.sq.x, sw = 0.68 + 0.32 * sq;
    // the face: two eyes set into the front of the dome, low down
    const eyes = [-1, 1].map((s) => v3.add(bc, v3.add(v3.scale(rr, s * 0.062 * OS * sw), v3.add(v3.scale(f, 0.118 * OS * sw), v3.scale(mAxis, -0.045 * OS)))));
    const anchors = { mantle: v3.add(bc, v3.scale(mAxis, 0.17 * OS)), eye: eyes[1]!, jar: v3.add(jarAt(0.35), [0, 0, JAR.R]) };
    buildArms(oc, r);
    const items: Item[] = [
      ...(this.card ? [{ mesh: "water", tone: 0, pattern: 13, cast: false } as Item] : []),
      { mesh: "seabed", tone: 0.23, pattern: 7, cast: false },
      ...ROCKS.map(([c, s, yaw, k]): Item => ({ mesh: k ? "rock1" : "rock0", model: frame(c, [Math.cos(yaw), Math.sin(yaw), 0], [-Math.sin(yaw), Math.cos(yaw), 0]), scale: s, tone: this.card ? ROCK_TONE_CARD : 0.42, pattern: 8 })),
      ...this.worms.flatMap((wm): Item[] => {
        const o = wm.open.x, n = wm.n, side = v3.norm(v3.cross(n, Math.abs(n[2]) > 0.9 ? [1, 0, 0] : UP));
        return [
          { mesh: "sphere", model: frame(v3.add(wm.p, v3.scale(n, 0.03)), side, n), scale: [0.011, 0.04, 0.011], tone: 0.5, pattern: 11 },
          { mesh: "sphere", model: frame(v3.add(wm.p, v3.scale(n, 0.062 + 0.012 * o)), side, n), scale: [0.006 + 0.03 * o, 0.006 + 0.018 * o, 0.006 + 0.03 * o], tone: 0.62, pattern: 10 },
        ];
      }),
      { mesh: "tube", tone: 0.6, pattern: 5, noise: 1.6, flag: 1 },
      { mesh: "web", tone: 0.5, pattern: 3, noise: 1.6, cast: false, sqz: 1, flag: 1 },
      { mesh: "sphere", model: frame(bc, rr, mAxis), scale: [0.152 * OS * br * sw, 0.19 * OS * br * (0.85 + 0.15 * sq), 0.142 * OS * br * sw], tone: 0.62, pattern: 3, shape: 1, sqz: 2, flag: 1 },
      // the eyes sit on soft turrets with a little lid over each: the one bit of real anatomy the simple dome keeps
      ...eyes.map((e): Item => ({ mesh: "sphere", model: frame(v3.sub(e, v3.scale(f, 0.012 * OS)), rr, f), scale: [0.046 * OS, 0.04 * OS, 0.046 * OS], tone: 0.62, pattern: 3, sqz: 2, flag: 1 })),
      ...eyes.map((e): Item => ({ mesh: "sphere", model: translate(e), scale: [0.034 * OS, 0.034 * OS, 0.034 * OS], tone: 0.62, pattern: 4, sqz: 2, flag: 1 })),
      ...eyes.map((e): Item => ({ mesh: "sphere", model: frame(v3.add(e, v3.scale(mAxis, 0.024 * OS)), rr, f), scale: [0.032 * OS, 0.028 * OS, 0.013 * OS], tone: 0.62, pattern: 3, sqz: 2, flag: 1 })),
      ...oc.parts.map((p): Item => {
        const c = Math.cos(p.rot), s = Math.sin(p.rot), ct = Math.cos(p.tilt || 0), st = Math.sin(p.tilt || 0);
        return { mesh: "shell", model: frame(p.pos, [c, s, 0], [-s * ct, c * ct, st]), scale: [0.055 * p.size, 0.055 * p.size, 0.034 * p.size], tone: 0.66, pattern: 9, flag: p.state === "held" ? 1 : 0 };
      }),
      ...crab.items(),
      { mesh: "jar", model: frame([JAR.o[0], JAR.o[1], JAR.zc], [JAR.ax[0], JAR.ax[1], 0], [-JAR.ax[1], JAR.ax[0], 0]), tone: 0.5, pattern: 12 },
    ];
    const key = v3.norm([0.25, 0.35, 1]), lc: Vec3 = [this.ctr[0], 0.3, 0.3], LVP = M4.mul(M4.ortho(-1.9, 1.9, -1.6, 1.6, 0.5, 10), M4.lookAt(v3.add(lc, v3.scale(key, 5)), lc, [0, 1, 0]));
    const lp = this.lampP || [0, 0, -9], J = jarLocal(oc.p);
    r.draw({
      VP, cam, items, light: this.light, key, LVP, skin: [oc.mottle.x, oc.dark.x, oc.pale.x, oc.cloud.x], gaze: oc.gaze, time: oc.cloudPh, blink: oc.blink, pupil: oc.pupil.x,
      lamp: [lp[0], lp[1], lp[2], this.lampK.x * 1.25], fog: [5.4, 9.8], height: this.card ? HEIGHT : [100, 101], water: this.card ? WATER_LINES : [0, 0, 0, 0], clear: this.card ? CLEAR : [0, 0, 0, 0], camo: [oc.camo.x, oc.camoKind, 0, 0], jarOn: J.s > -0.1 && J.rl < JAR.Rn + 0.06 ? 1 - sstep(JAR.L, JAR.L + 0.32, J.s) : 0,
      fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)),
      lines: { spacing: (this.card ? 2.4 : 2.6) * dpr, bloom: 0.32, bloomLod: this.card ? 2.6 : 3.4, origin: this.card ? lineOrigin(input.w, dpr) : 0, bg: this.host.palette.ground, caps: input.caps },
    });
    annotate({
      o: this.o, ob: this.ob, input, card: this.card, VP, S, F: S * D, ctr: this.ctr, clock: this.clock, oc, crab, worms: this.worms, snow: this.snow,
      lamp: this.lamp, lampP: this.lampP, lampK: this.lampK.x, stillT: this.stillT, headScreen: this.headScreen, anchors, labels: this.labels, readout: this.readout,
      palette: this.host.palette, fonts: this.host.fonts,
    });
  }

  destroy() {
    this.r?.destroy();
    this.r = null;
  }
}
