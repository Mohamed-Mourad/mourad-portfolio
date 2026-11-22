/*
  The butterfly (Studio) in its forest clearing: the world prototype's Specimen (camera, input
  mapping, drawing) as a Creature for the engine's host.
  Spec: experiments/creatures/worlds/butterfly/index.html; card changes:
  docs/design/morad-com/06-creature-worlds.md (framing from the band, overscan, the world under
  the text, the letters warming in the sun, card input, reduced motion, touch settling).
*/
import { DEG, M4, Spring, bandProjection, clamp, follow, follow60, lerp, prng, project, ray, v3, type Mat4, type Vec3 } from "../engine/math";
import { READOUT_ALPHA, type Circle, type Creature, type CreatureFactory, type Force, type Host, type Input, type Probe, type Sample } from "../engine/types";
import { ANATOMY } from "./anatomy";
import { Backdrop, drawOverlay, type Mote } from "./draw2d";
import { Renderer } from "./renderer";
import { Butterfly, type SimInput, type Threat } from "./sim";
import { EXT, FLY, WORLD, World, branchDraws, d2, grassGeometry, leafGeometry, scene, tubeGeometry, type Flower } from "./world";

/** Camera distance (units) and the card's framing: S from the band's height only (06, section 1). */
const D = 9;
const CARD_EL = 17;
/**
 * The camera follow's x clamp in a card. The prototype's was max(0, 3.3 − w/S/2), which depends on the
 * card's width; a card's camera must not. 1.8 = the follow (0.6·x) at the butterfly's widest reach
 * (x = 3), so in practice it never clamps and the butterfly stays in view on the narrowest card.
 */
const SPAN_CARD = 1.8;
/** The plane the fingertip is unprojected onto (the prototype's finger plane). */
const PLANE_Y = 0.15;
/**
 * How far above the body its wings may reach (world units), with a margin: a folded forewing stands
 * about 0.95 tall, and the upstroke, the bob and the camera follow's lag carry the tips higher.
 */
const REACH = 1.35;
/** And how far (canvas px) below the subdomain row the reach is kept. */
const REACH_GAP = 10;
/** Card overscan: sward blades outside the prototype's rectangle (same density, a separate stream). */
const GRASS_EXT = 9000;
/** Footprint samples (u, v) inside each wing, and their radius in world units. */
const FOOT: ReadonlyArray<readonly ["fore" | "hind", ReadonlyArray<readonly [number, number]>, number]> = [
  ["fore", [[0.22, -0.1], [0.45, -0.2], [0.45, -0.42], [0.7, -0.5], [0.85, -0.45], [0.65, -0.25]], 0.11],
  ["hind", [[0.2, 0.12], [0.42, 0.15], [0.55, 0.3], [0.4, 0.45], [0.46, 0.7], [0.2, 0.35]], 0.1],
];
const BODY_FOOT = [[0.12, 0.035], [0.03, 0.04], [-0.12, 0.03], [-0.3, 0.025]] as const;

type Pose = ReturnType<ButterflySpecimen["savePose"]>;

class ButterflySpecimen implements Creature {
  readonly ok: boolean;
  readonly glCanvas: HTMLCanvasElement | null;
  /** The still's warm-up: 4 s of 1/60 s steps (06, section 7). */
  readonly primeSteps = 240;
  private card: boolean;
  private host: Host;
  private rand: () => number;
  private bg: CanvasRenderingContext2D | null;
  private o: CanvasRenderingContext2D | null;
  private r: Renderer | null = null;
  private world: World;
  private b: Butterfly;
  private backdrop = new Backdrop();
  private motes: Mote[];
  private camAz = new Spring(0, 3, 1);
  private camEl = new Spring(0, 3, 1);
  private camX = new Spring(0, 0.9, 1);
  private camZ = new Spring(0.9, 0.9, 1);
  private labels = ANATOMY.map(() => 0);
  private still = 0;
  private pointHeld = 0;
  private pointed: Flower | null = null;
  /** The world's clock (s): sways, motes, light; also the tap sun's and threats' clock. */
  private clock = 0;
  private tapSunUntil = 0;
  private threat: { kind: Threat; at: number } | null = null;
  private bodyScreen: Vec3 | null = null;
  private S = 0;
  private wasInside = false;
  private forced: Force = null;
  /** Card: the state readout's fade (shown only while engaged). */
  private readout = 0;
  // what drawing needs, from step()
  private finger: Vec3 | null = null;
  private sunPresent = false;
  private lightAmt = 0.35;
  private light: Vec3 = [-1.2, -0.6, 3.4];
  private sunDir: Vec3 = [0, 0, 1];
  private pointer: Sample | null = null;
  /** Card, reduced motion: the still's pose, restored for the rest frame. */
  private restPose: Pose | null = null;

  constructor(host: Host) {
    this.host = host;
    this.card = host.mode === "card";
    this.rand = prng(53);
    const wr = prng(911);
    // The prototype's card drew its branch and sward from the world stream after the stage's.
    if (this.card) for (let i = 0, n = branchDraws() + 5000 * 8; i < n; i++) wr();
    const bg = host.canvas(), cv = host.canvas(), ov = host.canvas();
    this.bg = bg.getContext("2d");
    this.o = ov.getContext("2d");
    const gl = cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    let ok = !!gl && !!this.o && !!this.bg;
    if (gl && ok) {
      try {
        this.r = new Renderer(gl, cv, this.rand, host.palette);
      } catch (error) {
        console.error(error);
        ok = false;
      }
    }
    this.world = new World(this.rand, wr);
    this.b = new Butterfly(this.world, this.rand);
    if (this.r) {
      try {
        this.r.addGeometry("branch", tubeGeometry(this.world.branch.tubes));
        this.r.addGeometry("leaf", leafGeometry());
        this.r.addGeometry("grass", grassGeometry(this.card ? 3200 : 5000, wr, this.card ? { n: GRASS_EXT, rand: prng(4271) } : undefined));
      } catch (error) {
        console.error(error);
        ok = false;
      }
    }
    const rand = this.rand;
    this.motes = Array.from({ length: 40 }, (): Mote => [(rand() * 2 - 1) * 3, rand() * 1.4 - 0.4, rand() * 2.2, rand() * 6.28, 0.3 + rand() * 0.7]);
    this.ok = ok;
    this.glCanvas = gl ? cv : null;
  }

  // ---------------------------------------------------------------- camera and rays
  private view(input: Input) {
    const f = this.forced;
    const az = f?.az != null ? f.az * DEG : this.camAz.x, de = f?.el != null ? f.el * DEG : this.camEl.x;
    const cx = f?.cx ?? this.camX.x, cz = f?.cz ?? this.camZ.x;
    const w = input.w, h = this.card ? input.band.h : input.h;
    const S = this.card ? h / 2.2 : w < 600 ? Math.min(w / 5.2, h / 4.0) : Math.min(w / 6.2, h / 3.3);
    const fovy = 2 * Math.atan(h / 2 / (S * D)), el = (this.card ? CARD_EL : h > w * 1.2 ? 28 : 17) * DEG + de;
    const ctr: Vec3 = [cx, 0.2, cz], eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)]);
    const vp = M4.mul(M4.persp(fovy, w / h, 0.1, 80), M4.lookAt(eye, ctr, [0, 0, 1]));
    // card: the band's camera, continued up the whole card (06, section 1)
    const VP = this.card ? bandProjection(vp, input.h, input.band.h) : vp;
    return { VP, cam: eye, S };
  }
  private span(input: Input, S: number) {
    return this.card ? SPAN_CARD : Math.max(0, 3.3 - input.w / S / 2);
  }
  /** Where the canvas point's ray crosses the plane y = Y. */
  private plane(VP: Mat4, x: number, y: number, input: Input, Y = PLANE_Y): Vec3 | null {
    const [p0, p1] = ray(VP, x, y, input.w, input.h);
    if (Math.abs(p1[1] - p0[1]) < 1e-6) return null;
    return v3.lerp(p0, p1, (Y - p0[1]) / (p1[1] - p0[1]));
  }
  /** Your fingertip in the clearing: where the cursor's ray crosses the middle of it. */
  private fingerAt(VP: Mat4, x: number, y: number, input: Input): Vec3 | null {
    const g = this.plane(VP, x, y, input);
    if (!g || g[2] < 0.05 || g[2] > FLY.z + 0.8 || Math.abs(g[0]) > FLY.x) return null;
    g[2] = clamp(g[2], 0.3, FLY.z);
    return g;
  }
  private groundAt(VP: Mat4, x: number, y: number, input: Input): Vec3 | null {
    const [p0, p1] = ray(VP, x, y, input.w, input.h);
    if (p1[2] > p0[2] - 1e-6) return null;
    return v3.lerp(p0, p1, p0[2] / (p0[2] - p1[2]));
  }
  /**
   * The butterfly stays below the band's top (06, section 3). At this scale its wings
   * reach about a forewing above its body, so the ceiling is applied to that reach, kept clear of the
   * subdomain row (which it may never cover). Returns the canvas y the reach must stay below.
   */
  private reachLimit(input: Input) {
    const L = input.text.layout;
    return L ? Math.min(input.text.ceiling, L.host.y + L.host.h + REACH_GAP) : input.text.ceiling;
  }
  /** Whether a body at p keeps its wings below the subdomain row. */
  private fits(p: readonly number[], VP: Mat4, input: Input) {
    return project(VP, [p[0]!, p[1]!, p[2]! + REACH], input.w, input.h)[1] >= this.reachLimit(input) - 1;
  }
  /** A flight target (or the fingertip) lowered until the wings above it are below the subdomain row. */
  private lower(p: Vec3, VP: Mat4, input: Input, reach = REACH): Vec3 {
    const limit = this.reachLimit(input);
    const top = project(VP, [p[0], p[1], p[2] + reach], input.w, input.h)[1];
    if (top >= limit) return p;
    const per = top - project(VP, [p[0], p[1], p[2] + reach + 1], input.w, input.h)[1];
    if (per <= 1e-3) return p;
    return [p[0], p[1], Math.max(0.12, p[2] - (limit - top) / per)];
  }

  // ---------------------------------------------------------------- the letters warm in the sun (06, section 3)
  /**
   * The butterfly's wink, hover only: as the flowers open in your light, the name's letters warm in
   * it. Each letter within 0.4·S of the sun (the pointer) is lit by a smooth falloff of its distance,
   * times how present the sun is (it fades in and out with the butterfly's own sun, 3.2 rad/s).
   */
  private warmLetters(input: Input, S: number) {
    const L = input.text.layout, p = input.pointer;
    if (!L || !p || !input.inside || input.reduced) return;
    const sun = clamp(this.b.sun.x, 0, 1), R = 0.4 * S;
    if (sun < 0.01) return;
    for (const l of L.letters) {
      const d = Math.hypot(l.x + l.w / 2 - p.x, l.y + l.h / 2 - p.y);
      if (d >= R) continue;
      const k = 1 - d / R;
      input.text.light(l.i, k * k * (3 - 2 * k) * sun);
    }
  }

  // ---------------------------------------------------------------- input
  move(q: Sample, p: Sample, v: number) {
    if (Math.hypot(p.x - q.x, p.y - q.y) > 2.5) this.still = 0;
    // threat: how close did this stroke pass to the body, and how fast?
    const bs = this.bodyScreen;
    if (bs && this.S) {
      const dx = p.x - q.x, dy = p.y - q.y, L2 = dx * dx + dy * dy || 1;
      const k = clamp(((bs[0] - q.x) * dx + (bs[1] - q.y) * dy) / L2, 0, 1), dmin = Math.hypot(q.x + dx * k - bs[0], q.y + dy * k - bs[1]) / this.S;
      if (dmin < 0.5 && v > 900) this.threat = { kind: "flee", at: this.clock };
      else if (dmin < 0.9 && v > 550 && !this.threat) this.threat = { kind: "startle", at: this.clock };
    }
  }

  press(p: Sample, input: Input, pointerType: string) {
    if (this.card) return;
    if (pointerType !== "mouse") this.tapSunUntil = this.clock + 3.5;
    const bs = this.bodyScreen;
    if (bs && Math.hypot(p.x - bs[0], p.y - bs[1]) < 0.35 * this.S) this.b.warn();
    else {
      const g = this.groundAt(this.view(input).VP, p.x, p.y, input);
      if (g && Math.abs(g[0]) < FLY.x - 0.2 && g[1] > -0.9 && g[1] < 0.6 && this.world.flowers.every((f) => d2(f.base, g) > 0.45)) this.world.grow(g[0], g[1]);
    }
  }

  // ---------------------------------------------------------------- simulation
  step(input: Input) {
    const { dt, reduced } = input, b = this.b, W = this.world, card = this.card;
    // Card + reduced motion: dt = 0 snaps the pose to the input (06, section 5). With dt > 0 (the
    // still's warm-up) the clearing runs as it does without reduced motion, so its state is the still's.
    const snapOnly = card && reduced && dt === 0;
    const R = reduced && !card;
    const ptr = input.pointer, inside = input.inside;
    if (inside && !this.wasInside) this.still = 0;
    this.wasInside = inside;
    const px = ptr && inside ? clamp((ptr.x / input.w) * 2 - 1, -1, 1) : 0;
    const py = ptr && inside ? clamp(((ptr.y - input.band.top) / input.band.h) * 2 - 1, -1, 1) : 0;
    if (!reduced) { this.camAz.set(px * 6 * DEG); this.camEl.set(-py * 3 * DEG); this.camAz.step(dt); this.camEl.step(dt); }
    // the camera drifts after the butterfly, so it stays the centre of the picture
    const S0 = this.view(input).S, span = this.span(input, S0);
    this.camX.set(clamp(b.pos[0] * 0.6, -span, span));
    this.camZ.set(card ? 0.55 + b.pos[2] * 0.5 : 0.78 + b.pos[2] * 0.25);
    if (R) { this.camX.x = this.camX.target; this.camZ.x = this.camZ.target; }
    else if (!snapOnly) { this.camX.step(dt); this.camZ.step(dt); }
    const f = this.forced;
    if (f?.cx != null) this.camX.x = this.camX.target = f.cx;
    if (f?.cz != null) this.camZ.x = this.camZ.target = f.cz;
    const { VP, S } = this.view(input);
    this.S = S;
    const sunPresent = inside || this.clock < this.tapSunUntil;
    let finger = ptr && sunPresent ? this.fingerAt(VP, ptr.x, ptr.y, input) : null;
    // card: the fingertip is held low enough that a butterfly on it keeps clear of the subdomain row
    if (finger && card) finger = this.lower(finger, VP, input);
    this.still = finger && input.speed < 60 ? this.still + dt : 0;
    const sunPlate: Vec3 | null = finger ? [finger[0], finger[1] - 0.8, 0] : null;
    // pointing at a flower
    let pf: Flower | null = null;
    if (ptr && sunPresent) {
      let bd = 0.32 * S;
      for (const fl of W.flowers) { const q = project(VP, fl.surfaceAt(W.t), input.w, input.h), d = Math.hypot(q[0] - ptr.x, q[1] - ptr.y); if (d < bd) { bd = d; pf = fl; } }
    }
    this.pointHeld = pf && pf === this.pointed ? this.pointHeld + dt : 0;
    this.pointed = pf;
    const bs = project(VP, b.pos, input.w, input.h);
    this.bodyScreen = bs;
    const cursorDist = ptr && sunPresent ? Math.hypot(ptr.x - bs[0], ptr.y - bs[1]) / S : 9;
    const threat = this.threat && this.clock - this.threat.at < 0.25 ? this.threat.kind : null;
    this.threat = null;
    const shaft = b.pos[0] > -1.7 && b.pos[0] < -0.6 ? 0.45 : 0; // the twig stands in a patch of light
    const text = input.text;
    const inp: SimInput = {
      sunPresent, sunPlate, finger, fingerStill: this.still, pointFlower: pf, pointHeld: this.pointHeld, cursorDist, speed: input.speed, threat, shaft,
      settling: input.settling,
      mustLeave: card && text.mustLeave,
      lower: card ? (p) => this.lower(p, VP, input) : (p) => p,
    };
    b.fits = card ? (p) => this.fits(p, VP, input) : () => true;
    if (snapOnly) {
      // no perch cuts in a card: the rest frame is the still's pose, the awake frame the prototype's reduced pose in your light
      if (!this.restPose) this.restPose = this.savePose();
      else this.loadPose(this.restPose);
      // (if the still caught it in flight it stays where it is, lit, rather than jumping to where it was going)
      if (inside && !b.flying) b.update(0, inp, true, false);
      else if (inside) { b.sun.x = b.sun.target = 1; b.sun.v = 0; }
    } else {
      W.step(dt, finger, R);
      b.update(dt, inp, R);
    }
    if (card && !snapOnly) this.warmLetters(input, S);
    this.clock += R ? 0 : dt;
    if (card) this.readout = reduced ? (input.engaged ? 1 : 0) : lerp(this.readout, input.engaged ? 1 : 0, follow(8, dt));
    this.lightAmt = clamp(Math.max(b.sun.x, 0.35), 0, 1);
    this.light = finger ? [finger[0], finger[1] - 1.2, finger[2] + 1.6] : [-1.2, -0.6, 3.4];
    let sd = v3.norm(v3.sub(this.light, b.pos));
    if (sd[2] < 0.74) { sd = v3.norm([sd[0], sd[1], 0]); sd = v3.norm([sd[0] * 0.67, sd[1] * 0.67, 0.74]); }
    this.sunDir = sd;
    this.finger = finger;
    this.sunPresent = sunPresent;
    this.pointer = ptr;
  }

  private savePose() {
    const b = this.b, sp = (s: Spring) => [s.x, s.v, s.target] as const;
    return {
      pos: [...b.pos] as Vec3, vel: [...b.vel] as Vec3, mode: b.mode, flight: b.flight, state: b.state,
      perch: b.perch, perchPos: [...b.perch.pos] as Vec3, act: b.act ? { ...b.act } : null, perchYaw: b.perchYaw,
      springs: [b.thF, b.thH, b.yaw, b.pitch, b.roll, b.ant, b.sun, b.tongue].map(sp),
      tw: [b.twF, b.twH, b.bendF, b.bendH, b.sweepF] as const,
    };
  }
  private loadPose(p: Pose) {
    const b = this.b;
    b.pos = [...p.pos];
    b.vel = [...p.vel];
    b.mode = p.mode;
    b.flight = p.flight;
    b.state = p.state;
    b.perch = p.perch;
    b.perch.pos = [...p.perchPos];
    b.act = p.act ? { ...p.act } : null;
    b.perchYaw = p.perchYaw;
    [b.thF, b.thH, b.yaw, b.pitch, b.roll, b.ant, b.sun, b.tongue].forEach((s, i) => { const v = p.springs[i]!; s.x = v[0]; s.v = v[1]; s.target = v[2]; });
    [b.twF, b.twH, b.bendF, b.bendH, b.sweepF] = p.tw;
  }

  // ---------------------------------------------------------------- drawing
  draw(input: Input) {
    if (!this.r || !this.o || !this.bg) return;
    const { VP, cam, S } = this.view(input), b = this.b, W = this.world, card = this.card, { w, h, dpr } = input;
    const P = (p: readonly number[]) => project(VP, p, w, h);
    const { ground, items } = scene(W, card);
    const E = card ? EXT : WORLD;
    const cw = this.glCanvas?.width ?? Math.round(w * dpr);
    this.r.draw({
      b, VP, cam, light: this.light, sunDir: this.sunDir, lightAmt: this.lightAmt, ground, items, clock: this.clock,
      fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)),
      spacing: (card ? 2.4 : 2.7) * dpr, bloomLod: card ? 2.8 : 3.6, origin: card ? cw / 2 : 0, ext: [E.x, E.y0, E.y1], caps: input.caps,
    });
    const { palette, fonts } = this.host;
    this.backdrop.draw({ ctx: this.bg, dpr, P, clock: this.clock, card, groundRgb: palette.groundRgb, inkRgb: palette.inkRgb, origin: card ? cw / 2 : 0, caps: input.caps });
    drawOverlay({
      ctx: this.o, w, h, dpr, P, VP, S, cam, b, world: W, clock: this.clock, reduced: input.reduced, card, motes: this.motes,
      finger: this.finger, lightAmt: this.lightAmt, still: this.still, pointed: this.pointed, pointHeld: this.pointHeld,
      pointer: this.pointer, sunPresent: this.sunPresent, bodyScreen: P(b.pos), inkRgb: palette.inkRgb, accentRgb: palette.accentRgb,
      serif: fonts.serif, mono: fonts.mono, readout: READOUT_ALPHA * this.readout, inset: w < 400 ? 16 : 24,
      labels: this.labels, labelK: input.reduced ? 1 : follow60(0.14, input.dt), caps: input.caps,
    });
  }

  // ---------------------------------------------------------------- engine hooks
  settled() {
    const b = this.b;
    return !b.flying && b.t > b.settleUntil;
  }

  focusPoint(input: Input) {
    const { VP, S } = this.view(input);
    const bs = project(VP, this.b.pos, input.w, input.h);
    return { x: bs[0] + 0.6 * S, y: bs[1] - 0.45 * S };
  }

  footprint(input: Input): Circle[] {
    if (!this.card) return [];
    const { VP } = this.view(input), b = this.b, B = b.bodyMatrix(), out: Circle[] = [];
    const add = (p: readonly number[], r: number) => {
      const q = project(VP, p, input.w, input.h), qx = project(VP, [p[0]! + 0.1, p[1]!, p[2]!], input.w, input.h);
      out.push({ x: q[0], y: q[1], r: (Math.abs(qx[0] - q[0]) / 0.1) * r });
    };
    for (const [kind, pts, r] of FOOT) for (const side of [-1, 1]) for (const [u, v] of pts) add(b.wingPoint(kind, u, v, side, B), r);
    for (const [y, r] of BODY_FOOT) add(M4.apply3(B, [0, y, 0.03]), r);
    return out;
  }

  probe(input: Input): Probe | null {
    const { VP, S } = this.view(input), top = input.band.top, bw = input.w, bh = input.band.h;
    const P = (p: readonly number[]): [number, number] => { const q = project(VP, p, input.w, input.h); return [q[0], q[1] - top]; };
    const body = P(this.b.pos), here = this.b.perch.ref;
    let best: [[number, number], number] | null = null;
    for (const f of this.world.flowers) {
      if (f === here) continue;
      const q = P(f.surfaceAt(this.world.t));
      if (q[0] < 0.12 * bw || q[0] > 0.88 * bw || q[1] < 0.2 * bh || q[1] > 0.95 * bh) continue;
      const d = Math.hypot(q[0] - body[0], q[1] - body[1]);
      if (!best || d > best[1]) best = [q, d];
    }
    return { S, w: bw, h: bh, body, flower: best ? best[0] : [0.7 * bw, 0.75 * bh] };
  }

  force(f: Force) {
    this.forced = f;
  }

  destroy() {
    this.r?.destroy();
    this.r = null;
  }
}

const butterfly: CreatureFactory = (host) => new ButterflySpecimen(host);
export default butterfly;
