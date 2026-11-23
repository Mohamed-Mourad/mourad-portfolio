/*
  The octopus: explores, collects, hunts, hides, and comes to the light. Ported line for line
  from experiments/creatures/worlds/octopus/index.html (class Octopus). Changes, each for the
  card (06-creature-worlds.md):
  - frame-rate independence: the jet's plankton sparks (a 50% chance per frame) are a rate of
    30 per second; the arms are simulated in sub-steps of about 1/180 s however long the frame
    (3 per 60 Hz frame, as the prototype), with time-corrected Verlet so a changing step keeps
    the arms' velocity;
  - the text (06 section 3): `zMax` keeps the body under the band's top outside a visit, `leave`
    sends it away from the text, `touchOk` keeps an arm from reaching up over the text;
  - touch sleep (06 section 2): `settle()` sends it home and `hold` keeps it in the jar.
*/
import { DEG, Spring, clamp, lerp, smooth, sstep, v3, wrapAngle, type Vec2, type Vec3 } from "../engine/math";
import type { Crab } from "./crab";
import {
  BOUND, GARDEN, INSIDE, JAR, JAR_FACE, MOUTH, NEAR_ROCKS, OS, OUTSIDE, PEEK, PORCH, ROCKS, SHELLS0, SHELL_Z, SIT_Z, UP,
  ground, jarAt, jarLocal, jarR, pushRocks, rockPt, rot,
} from "./world";

// arms around the mouth, in order: angle from facing (deg), length, resting curl, tip lift, name
const ARMDEF = ([[-22, 0.82, 1.2, 0.5, "R1"], [-66, 0.94, -1.4, 0.3, "R2"], [-112, 0.98, 1.5, 0.25, "R3"], [-158, 0.9, -1.6, 0.3, "R4"],
  [158, 0.9, 1.6, 0.3, "L4"], [112, 0.98, -1.5, 0.25, "L3"], [66, 0.94, 1.4, 0.3, "L2"], [22, 0.82, -1.2, 0.5, "L1"]] as const).map(
  ([a, L, c, l, n]) => [a, L * OS, c, l, n] as const,
);
export const NP = 30; // points along each arm
export const armR = (u: number) => OS * (0.031 * Math.pow(1 - 0.95 * u, 1.7) + 0.0018 + 0.016 * Math.pow(Math.max(0, 1 - u / 0.12), 2));
/** armR at each point of an arm. */
const AR = Array.from({ length: NP }, (_, i) => armR(i / (NP - 1)));
/** Random calls one Octopus construction makes (arms 24, shells lying about 10, the garden's 9). */
export const OCTOPUS_RANDS = 43;
/** Arm sub-steps per second (the prototype's 3 per 60 Hz frame). */
const SUB_RATE = 180;
/** The jet leaves plankton sparks at this rate (the prototype: a 50% chance per 60 Hz frame). */
const JET_SPARKS = 30;

export type ArmMode = "rest" | "reach" | "carry" | "touch" | "explore" | "step";
export type OArm = {
  i: number; a: number; L: number; curl0: number; lift0: number; name: string; phase: number; vc: number; vs: number;
  mode: ArmMode; target: Vec3 | null; P: Vec3[] | null; Q: Vec3[] | null; pts: Vec3[]; ji: boolean[] | null; js: number[] | null; reT: number; hPrev: number;
};
export type ShellState = "scattered" | "placed" | "floor" | "falling" | "claimed" | "held";
export type Shell = { pos: Vec3; vel: Vec3; rot: number; rotv: number; tilt: number; tiltv: number; state: ShellState; slot: number | null; size: number; seed: number; splash: number };
export type Grain = { p: Vec3; v: Vec3; life: number; size: number };
export type Ink = { p: Vec3; v: Vec3; r0: number; life: number; seed: number };
export type Sparkle = { p: Vec3; v: Vec3; life: number; max: number; s: number };
type PoseKind = "perch" | "swim" | "pounce" | "trail" | "tuck";
export type Pose = { kind: PoseKind; stiff: number; wave: number; tv?: Vec3 | null; c?: number; open?: number; back?: Vec3 };
type RockHide = { kind: "rock"; k: number; spot: Vec3; side: Vec3; face: number; out: Vec3; cost: number };
type Hide = { kind: "jar"; cost?: number } | RockHide;
type DenPhase = "go" | "enter" | "hide" | "peek" | "exit";
type Den = { phase: DenPhase; t0: number; fast: boolean; hide: Hide; from?: Vec3; peek?: number; toCentre?: boolean };
type RoamKind = "rock" | "sand" | "jar" | "cruise" | "collect" | "garden" | "home" | "crab";
type Roam = { kind: RoamKind; rock?: number; goal?: Vec2; z?: number; look?: Vec3; probe?: () => Vec3; dig?: boolean; swim?: boolean; dur?: number; phase: "go" | "probe"; t0: number };
type Hunt = { phase: "stalk" | "pounce" | "grope"; t0: number; from?: Vec3; to?: Vec2; spooked?: boolean; slow?: boolean; nextT?: number };
type Fetch = { part: Shell; phase: "go" | "reach" | "carry" | "place"; t0: number; t1: number; was: ShellState; slot: number | null; arm: OArm | null };
type Frame = { H: Vec3; m: Vec3; f: Vec3; r: Vec3; C: Vec3; bc: Vec3 };

/** What the octopus is told each step. */
export type OInput = {
  lamp?: Vec3 | null; lampSpeed?: number; still?: number; tapBody?: boolean; threat?: boolean; drop?: Vec2;
  /** The highest its body may be here (outside a text visit, card mode). */
  zMax?: number;
  /** The highest an arm point may be (card: the band's top, behind the body), so no arm reaches up over the text. */
  armTop?: number;
  /** Whether an arm may reach to touch the light (false while the light is over the text). */
  touchOk?: boolean;
  /** The text governor's mustLeave. */
  leave?: boolean;
  /** Touch sleep: stay in the jar once home. */
  hold?: boolean;
  /** Stop (06, after founder review): crawl to the centre of the sand and rest there. */
  stop?: boolean;
  /**
   * Card: where the body can be framed (06, after founder review: it never leaves its card). For a
   * place's depth and height, the world x range and the nearest y its body may take.
   */
  box?: (y: number, z: number) => { x0: number; x1: number; y0: number; y1: number };
  /** Card: keeps an arm point where the frame can show it (sideways about the body, and above the card's foot). */
  wall?: (p: Vec3, r: number) => void;
};

/** The centre pose (stopped, and the still): where it rests, facing the viewer, arms relaxed on the sand. */
export const CENTRE: Vec2 = [0, 0.1];
const CENTRE_YAW = -Math.PI / 2;
/** Stop: the last approach eases into the centre pose over this long (s). */
const SETTLE = 0.3;
/** Stop: travel speed caps, crawling and swimming (units/s), and how firmly it closes in. */
const STOP_SWIM = 0.5, STOP_GAIN = 1.8;
/** Card: the body roams within this distance of CENTRE, so a stop at the prototype's own swimming speed is home in time (units). */
const CARD_RANGE = 1.6;
/** Body springs at rest: the centre pose's colour and life (no breath or ripple: the frame is still). */
type RestSprings = { sq: number; dark: number; pale: number; mottle: number; cloud: number; breath: number; live: number; camo: number; pupil: number };
export type BodyPose = { p: Vec3; yaw: number; m: Vec3; arms: Vec3[][]; s: RestSprings; gaze: Vec3; blink: number; contract: number };
const REST_SPRINGS: RestSprings = { sq: 1, dark: 0, pale: 0, mottle: 0.45, cloud: 0, breath: 0, live: 0, camo: 0, pupil: 0.18 };
/** Card frame: goals stay this far (units) inside where the frame can show the body, so it turns back before the edge. */
const TURN = 0.15;
/** Card frame: how fast the body is eased back inside the frame's reach (units/s): the prototype's crawling speed, so no correction is faster than the animal walks. */
const BOX_SPEED = 0.2;
/** The centre pose keeps its arms within this box about CENTRE (units), so it fits the narrowest card (272 px). */
const REST_REACH = { x: 0.5, yFront: 0.45 };

export class Octopus {
  p: Vec3 = [INSIDE[0], INSIDE[1], INSIDE[2]];
  sq = new Spring(0.85, 5, 1);
  v: Vec3 = [0, 0, 0];
  yaw = new Spring(JAR_FACE, 2.2, 1);
  t = 0;
  state = "HIDING";
  m: Vec3 = v3.norm([-JAR.ax[0], -JAR.ax[1], 0.1]);
  contract = 0;
  pulsePh = 0;
  perched = false;
  dark = new Spring(0.3, 8, 1);
  pale = new Spring(0, 9, 1);
  mottle = new Spring(0.5, 2, 1);
  cloud = new Spring(0, 3.2, 1);
  cloudPh = 0;
  breath = new Spring(1, 3.2, 1);
  live = new Spring(1, 2, 1);
  gaze: Vec3 = [1, 0, -0.1];
  gazeT: Vec3 = this.gaze;
  arms: OArm[];
  parts: Shell[];
  grains: Grain[] = [];
  inks: Ink[] = [];
  sparks: Sparkle[] = [];
  blink = 0;
  blinkT = -9;
  nextBlink = 3;
  pupil = new Spring(0.2, 5, 1);
  fetch: Fetch | null = null;
  touchArm: OArm | null = null;
  probe: OArm[] = [];
  steps: { arm: OArm; t0: number }[] = [];
  nextStep = 0;
  lastStep: OArm | null = null;
  flashT = -9;
  hunt: Hunt | null = null;
  roam: Roam | null = null;
  lastKind = "";
  camo = new Spring(0, 5, 1);
  camoKind = 2;
  hug: OArm[] = [];
  threatAt: Vec3 | null = null;
  interest = 0;
  curT = 0;
  boredUntil = 0;
  touchT = 0;
  lastHome = 0;
  lastHunt = 6;
  goal: number[];
  den: Den | null;
  pose: Pose = { kind: "tuck", stiff: 0.9, wave: 0.2 };
  private jetAcc = 0;
  private armTop = Infinity;
  private wall: OInput["wall"] = undefined;
  private box: OInput["box"] = undefined;
  /** Stop: on its way to the centre. */
  stopping = false;
  /** In the centre pose and holding it (stopped, or the still before play). */
  resting = false;
  private settle: { t: number; from: BodyPose; crab: import("./crab").CrabPose | null } | null = null;
  private stopT = 0;
  private restCache: BodyPose | null = null;

  constructor(private rand: () => number) {
    this.goal = this.p.slice();
    this.arms = ARMDEF.map(([a, L, c, l, name], i): OArm => ({ i, a, L, curl0: c, lift0: l, name, phase: rand() * 6.28, vc: 0.55 + rand() * 0.9, vs: (rand() - 0.5) * 0.5, mode: "rest", target: null, P: null, Q: null, pts: [], ji: null, js: null, reT: 0, hPrev: 0 }));
    this.parts = SHELLS0.map(([x, y, s]): Shell => ({ pos: [x, y, ground(x, y) + SHELL_Z(s)], vel: [0, 0, 0], rot: rand() * 6, rotv: 0, tilt: 0, tiltv: 0, state: "scattered", slot: null, size: s, seed: rand() * 6, splash: 0 }));
    for (let i = 0; i < 3; i++) {
      const slot = [1, 3, 5][i]!, [x, y] = GARDEN[slot]!;
      this.parts.push({ pos: [x, y, ground(x, y) + SHELL_Z(0.9)], vel: [0, 0, 0], rot: rand() * 6, rotv: 0, tilt: 0, tiltv: 0, state: "placed", slot, size: 0.8 + rand() * 0.3, seed: rand() * 6, splash: 0 });
    }
    // the first thing you see: it peeks out of its jar and comes out
    this.den = { phase: "hide", t0: -1.2, fast: false, hide: { kind: "jar" } };
    this.update(0.016, {}, false, null);
    for (let k = 0; k < 40; k++) for (const a of this.arms) this.simulate(a, 1 / 60, this.frameB(), this.pose, false);
  }

  get collection() { return this.parts.filter((p) => p.state === "placed").length; }
  facing(): Vec3 { return [Math.cos(this.yaw.x), Math.sin(this.yaw.x), 0]; }
  // the body's frame: one round dome; m runs from where the arms meet up through the dome; f is where the eyes face; arms grow from the rim underneath
  frameB(): Frame {
    const m = this.m, f0 = this.facing();
    let f = v3.sub(f0, v3.scale(m, v3.dot(f0, m)));
    f = v3.len(f) < 1e-4 ? v3.norm(v3.cross(m, [1, 0, 0])) : v3.norm(f);
    const r = v3.cross(f, m), H = this.p;
    return { H, m, f, r, C: v3.add(H, v3.scale(m, -0.05 * OS)), bc: v3.add(H, v3.scale(m, 0.09 * OS)) };
  }
  radial(arm: OArm, B: Frame) { const a = arm.a * DEG; return v3.norm(v3.add(v3.scale(B.f, Math.cos(a)), v3.scale(B.r, Math.sin(a)))); }
  root(arm: OArm, B: Frame) { return v3.add(B.C, v3.scale(this.radial(arm, B), 0.075 * OS)); }
  tip(arm: OArm): Vec3 { return arm.pts[NP - 1]!; }
  free(arm: OArm) { return arm.mode === "rest"; }
  // the free arm whose root points most nearly toward a target (high targets go to a side arm, so a reach never crosses the face)
  pickArm(target: readonly number[], B = this.frameB(), excl: OArm[] = []) {
    let best: OArm | null = null, bd = 9;
    for (const a of this.arms) {
      if (!this.free(a) || excl.includes(a)) continue;
      const ro = this.root(a, B), dir = v3.norm(v3.sub(target, ro)), rd = this.radial(a, B);
      const d = 1 - v3.dot(dir, rd) + (target[2]! > this.p[2] + 0.1 && Math.abs(a.a) < 40 ? 0.6 : 0);
      if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  release(arm: OArm | null) { if (arm) { arm.mode = "rest"; arm.target = null; } }
  endProbe() { for (const a of this.probe) this.release(a); this.probe = []; }
  endSteps() { for (const s of this.steps) this.release(s.arm); this.steps = []; }
  dropHeld() {
    if (!this.fetch) return;
    const p = this.fetch.part;
    if (p.state === "held" || p.state === "claimed") { p.state = this.fetch.was || "floor"; p.pos[2] = ground(p.pos[0], p.pos[1]) + SHELL_Z(p.size); }
    this.release(this.fetch.arm); this.fetch = null;
  }
  spark(p: readonly number[], n: number, spread: number, v0: readonly number[] = [0, 0, 0]) {
    const rand = this.rand;
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.28, b = (rand() - 0.5) * 3, r = rand() * spread;
      this.sparks.push({ p: [p[0]! + Math.cos(a) * r, p[1]! + Math.sin(a) * r, p[2]! + b * r * 0.3], v: [v0[0]! + (rand() - 0.5) * 0.1, v0[1]! + (rand() - 0.5) * 0.1, v0[2]! + (rand() - 0.2) * 0.08], life: 0, max: 0.9 + rand() * 1.4, s: 0.5 + rand() });
    }
    if (this.sparks.length > 260) this.sparks.splice(0, this.sparks.length - 260);
  }
  // where to hide from a threat: the nearest of the jar (inside, by the mouth) and the flanks of the rocks, on the side away from the danger
  hideSpot(threat: Vec3 | null): Hide {
    const th = threat || [this.p[0], -3, 0.6];
    let best: Hide = { kind: "jar", cost: v3.len(v3.sub(this.p, OUTSIDE)) + 0.1 };
    for (const k of [0, 1, 2, 3, 5]) {
      const [c, sz] = ROCKS[k]!;
      let aw: Vec2 = [c[0] - th[0], c[1] - th[1]];
      const al = Math.hypot(aw[0], aw[1]) || 1;
      aw = [(aw[0] / al) * 0.6, (aw[1] / al) * 0.6 + 0.4];
      const base = Math.atan2(aw[1], aw[0]), toMe = Math.atan2(this.p[1] - c[1], this.p[0] - c[0]);
      for (const sd of [-0.8, 0.8]) {
        const an = base + sd, d: Vec2 = [Math.cos(an), Math.sin(an)], er = 1 / Math.hypot(d[0] / sz[0], d[1] / sz[1]), sp: Vec2 = [c[0] + d[0] * (er + 0.23), c[1] + d[1] * (er + 0.23)];
        if (sp[0] < BOUND.x0 || sp[0] > BOUND.x1 || sp[1] < BOUND.y0 || sp[1] > BOUND.y1) continue;
        const z = ground(sp[0], sp[1]) + SIT_Z * 0.72, q: Vec3 = [sp[0], sp[1], z], q0 = q.slice();
        if (this.box) { const b = this.box(sp[1], z); if (sp[0] < b.x0 || sp[0] > b.x1 || sp[1] < b.y0 || Math.hypot(sp[0] - CENTRE[0], sp[1] - CENTRE[1]) > CARD_RANGE) continue; }
        pushRocks(q, 0.2);
        if (v3.len(v3.sub(q, q0)) > 0.05) continue;
        const J = jarLocal(q);
        if (J.s > -0.2 && J.s < JAR.L + 0.1 && J.rl < JAR.R + 0.2) continue;
        const cost = Math.hypot(sp[0] - this.p[0], sp[1] - this.p[1]) + Math.abs(wrapAngle(an - toMe)) * 0.05;
        if (cost < (best.cost ?? 9)) best = { kind: "rock", k, spot: q, side: [-d[1] * Math.sign(sd), d[0] * Math.sign(sd), 0], face: Math.atan2(c[1] - sp[1], c[0] - sp[0]), out: [d[0], d[1], 0], cost };
      }
    }
    return best;
  }
  denPts(Q: Den): Vec3[] {
    const H = Q.hide, from = Q.from!;
    if (H.kind === "jar") return this.denPath(from);
    const mid = v3.add(v3.lerp(from, H.spot, 0.5), [0, 0, 0.22]);
    pushRocks(mid, 0.3);
    return [from, mid, H.spot];
  }
  endHug() { for (const a of this.hug) this.release(a); this.hug = []; }
  // startled: a cloud of ink where it was, and it jets to the nearest cover, taking on its colour as it goes
  startRetreat() {
    const D = this.den, rand = this.rand;
    if (D && D.phase === "enter") return;
    this.dropHeld(); this.endProbe(); this.endSteps(); this.release(this.touchArm); this.touchArm = null; this.hunt = null; this.roam = null; this.interest = 0; this.boredUntil = this.t + 6;
    if (D && (D.phase === "hide" || D.phase === "peek" || D.phase === "exit")) {
      // already in cover: it shrinks back into it (half out of the mouth counts as outside)
      if (!(D.hide.kind === "jar" && D.phase === "exit" && jarLocal(this.p).s > JAR.L)) {
        D.phase = "hide"; D.t0 = this.t; D.fast = true;
        if (D.hide.kind === "jar") this.p = [INSIDE[0], INSIDE[1], INSIDE[2]];
        return;
      }
    }
    this.endHug();
    this.den = { phase: "enter", t0: this.t, from: [this.p[0], this.p[1], this.p[2]], fast: true, hide: this.hideSpot(this.threatAt) };
    for (let i = 0; i < 7; i++) this.inks.push({ p: v3.add(this.p, [(rand() - 0.5) * 0.12, (rand() - 0.5) * 0.08, (rand() - 0.3) * 0.12]), v: [(rand() - 0.5) * 0.08, (rand() - 0.5) * 0.05, 0.02 + rand() * 0.03], r0: 0.07 + rand() * 0.07, life: -i * 0.05, seed: rand() * 6 });
    this.spark(this.p, 40, 0.25);
    const gz = ground(this.p[0], this.p[1]);
    if (this.p[2] - gz < 0.45)
      for (let i = 0; i < 60; i++) {
        const a = rand() * 6.28, r = rand() * 0.3, s = 0.2 + rand() * 0.6;
        this.grains.push({ p: [this.p[0] + Math.cos(a) * r, this.p[1] + Math.sin(a) * r * 0.7, gz + 0.01], v: [Math.cos(a) * s * 0.5, Math.sin(a) * s * 0.4, 0.3 + rand() * 0.6], life: 0, size: 0.5 + rand() });
      }
  }
  /** Touch sleep (06 section 2): the prototype's `?home` path, from whatever it is doing. */
  goHome() {
    const D = this.den;
    if (D && D.hide.kind === "jar" && (D.phase === "go" || D.phase === "enter" || D.phase === "hide")) return;
    this.dropHeld(); this.endProbe(); this.endSteps(); this.endHug(); this.release(this.touchArm); this.touchArm = null; this.hunt = null; this.roam = null;
    this.den = { phase: "go", t0: this.t, fast: false, hide: { kind: "jar" } };
  }
  // ---------------------------------------------------------------- the centre pose and the stop (06, after founder review)
  /** Where the crab hides in the centre pose (set by the creature). */
  crabSpot: Vec2 = [0.7, 0.05];
  poseOf(): BodyPose {
    return {
      p: [this.p[0], this.p[1], this.p[2]], yaw: this.yaw.x, m: [this.m[0], this.m[1], this.m[2]], arms: this.arms.map((a) => a.pts.map((q) => [q[0], q[1], q[2]] as Vec3)),
      s: { sq: this.sq.x, dark: this.dark.x, pale: this.pale.x, mottle: this.mottle.x, cloud: this.cloud.x, breath: this.breath.x, live: this.live.x, camo: this.camo.x, pupil: this.pupil.x },
      gaze: [this.gaze[0], this.gaze[1], this.gaze[2]], blink: this.blink, contract: this.contract,
    };
  }
  private springs() { return { sq: this.sq, dark: this.dark, pale: this.pale, mottle: this.mottle, cloud: this.cloud, breath: this.breath, live: this.live, camo: this.camo, pupil: this.pupil }; }
  /** Sets the body to `a` blended toward `b` by k (k = 1: exactly b, springs at rest there). */
  private applyPose(a: BodyPose, b: BodyPose, k: number) {
    const L = (x: number, y: number) => x + (y - x) * k;
    this.p = [L(a.p[0], b.p[0]), L(a.p[1], b.p[1]), L(a.p[2], b.p[2])];
    const ty = b.yaw + 2 * Math.PI * Math.round((a.yaw - b.yaw) / (2 * Math.PI));
    this.yaw.x = this.yaw.target = k >= 1 ? b.yaw : L(a.yaw, ty); this.yaw.v = 0;
    this.m = k >= 1 ? [b.m[0], b.m[1], b.m[2]] : v3.norm(v3.lerp(a.m, b.m, k));
    const S = this.springs();
    for (const key of Object.keys(S) as (keyof RestSprings)[]) { const s = S[key]; s.x = s.target = L(a.s[key], b.s[key]); s.v = 0; }
    this.gaze = k >= 1 ? [b.gaze[0], b.gaze[1], b.gaze[2]] : v3.norm(v3.lerp(a.gaze, b.gaze, k));
    this.blink = L(a.blink, b.blink); this.contract = L(a.contract, b.contract); this.v = [0, 0, 0];
    this.arms.forEach((arm, i) => {
      const A = a.arms[i]!, Bp = b.arms[i]!, P: Vec3[] = Bp.map((q, j) => { const r = A[j] ?? q; return [L(r[0], q[0]), L(r[1], q[1]), L(r[2], q[2])]; });
      arm.P = P; arm.Q = P.map((q) => [q[0], q[1], q[2]]); arm.pts = P; arm.ji = null; arm.js = null; arm.hPrev = 0; arm.mode = "rest"; arm.target = null;
    });
  }
  /** The centre pose, computed once: perched at CENTRE facing the viewer, the arms let fall on the sand from the perch pose. Deterministic. */
  restPose(): BodyPose {
    if (this.restCache) return this.restCache;
    const save = this.poseOf(), t = this.t, keep = this.arms.map((a) => ({ P: a.P, Q: a.Q, pts: a.pts, ji: a.ji, js: a.js, hPrev: a.hPrev, mode: a.mode, target: a.target }));
    const S = this.springs();
    this.t = 0;
    this.p = [CENTRE[0], CENTRE[1], ground(CENTRE[0], CENTRE[1]) + SIT_Z]; this.yaw.x = CENTRE_YAW;
    const f0 = this.facing();
    this.m = v3.norm(v3.add(UP, v3.scale(f0, -0.3)));
    for (const key of Object.keys(S) as (keyof RestSprings)[]) S[key].x = REST_SPRINGS[key];
    const pose: Pose = { kind: "perch", stiff: 1.05, wave: 0.3 };
    for (const a of this.arms) { a.P = null; a.Q = null; a.ji = null; a.js = null; a.hPrev = 0; a.mode = "rest"; a.target = null; }
    // the arms are gathered in a little (the narrowest card must hold the whole pose); no frame from the live camera reaches in here
    const wall = this.wall, top = this.armTop;
    this.armTop = Infinity;
    this.wall = (p) => { p[0] = clamp(p[0], CENTRE[0] - REST_REACH.x, CENTRE[0] + REST_REACH.x); if (p[1] < CENTRE[1] - REST_REACH.yFront) p[1] = CENTRE[1] - REST_REACH.yFront; };
    for (let k = 0; k < 40; k++) { for (const a of this.arms) this.simulate(a, 1 / 60, this.frameB(), pose, true); this.separate(); }
    const rest = this.poseOf();
    rest.gaze = v3.norm([f0[0], f0[1] - 0.5, -0.12]); rest.blink = 0; rest.contract = 0;
    this.restCache = rest;
    // put everything back
    this.wall = wall; this.armTop = top;
    this.t = t;
    this.applyPose(save, save, 1);
    this.arms.forEach((a, i) => Object.assign(a, keep[i]));
    return rest;
  }
  /** Card frame: the body eases back inside where the frame can follow it (never a jump: at most BOX_SPEED). */
  private inBox(dt: number) {
    const b = this.box!(this.p[1], this.p[2]), k = BOX_SPEED * dt;
    if (b.x0 < b.x1) this.p[0] = clamp(clamp(this.p[0], b.x0, b.x1), this.p[0] - k, this.p[0] + k);
    if (this.p[1] < b.y0) this.p[1] = Math.min(b.y0, this.p[1] + k);
    else if (this.p[1] > b.y1 && b.y1 > b.y0) this.p[1] = Math.max(b.y1, this.p[1] - k);
    { const ex = this.p[0] - CENTRE[0], ey = this.p[1] - CENTRE[1], e = Math.hypot(ex, ey); if (e > CARD_RANGE) { const s = Math.max(CARD_RANGE, e - k) / e; this.p[0] = CENTRE[0] + ex * s; this.p[1] = CENTRE[1] + ey * s; } }
  }
  /** Snaps to the centre pose (the still; a stop under reduced motion). The crab hides; nothing is under way. */
  centre(crab: Crab) {
    this.dropHeld(); this.endProbe(); this.endSteps(); this.endHug(); this.release(this.touchArm); this.touchArm = null;
    this.den = null; this.hunt = null; this.roam = null; this.fetch = null; this.interest = 0; this.curT = 0; this.flashT = -9; this.threatAt = null;
    this.grains = []; this.inks = []; this.sparks = []; this.jetAcc = 0; this.pulsePh = 0; this.blinkT = -9; this.nextBlink = this.t + 3;
    const rest = this.restPose();
    this.applyPose(rest, rest, 1);
    this.goal = this.p.slice(); this.pose = { kind: "perch", stiff: 1.05, wave: 0.3 }; this.state = "RESTING"; this.perched = true;
    this.settle = null; this.resting = true; this.stopping = true;
    crab.rest(this.crabSpot);
  }
  /** Stop pressed: drop what it is doing and head for the centre. Out of the jar or cover first. */
  private beginStop(crab: Crab | null) {
    this.stopping = true; this.stopT = 0; this.settle = null;
    this.dropHeld(); this.endProbe(); this.endSteps(); this.release(this.touchArm); this.touchArm = null; this.hunt = null; this.roam = null; this.interest = 0; this.curT = 0; this.flashT = -9;
    const D = this.den;
    if (D && D.hide.kind === "jar" && D.phase === "hide") { D.phase = "peek"; D.t0 = this.t; D.peek = 1.2; }
    else if (D && D.hide.kind === "jar" && (D.phase === "peek" || D.phase === "exit")) { if (D.phase === "peek") D.peek = Math.min(D.peek ?? 1.2, 1.2); }
    else if (D) { this.endHug(); this.den = null; this.goal = this.p.slice(); }
    crab?.hide(this.crabSpot);
  }
  /** Play: roaming resumes from wherever it is (the centre pose, or on its way there). */
  private endStop(crab: Crab | null) {
    this.stopping = false; this.resting = false; this.settle = null;
    for (const s of Object.values(this.springs())) s.v = 0;
    crab?.release(this.t);
  }
  /** Home in the jar and done moving in: touch sleep may stop the loop. */
  get home() {
    const D = this.den;
    return !!D && D.hide.kind === "jar" && D.phase === "hide" && this.t - D.t0 > 1.2 && !this.inks.length && !this.grains.length;
  }
  // a path through the jar's mouth: from wherever it is, to just outside, through the mouth, to inside
  denPath(from: Vec3): Vec3[] {
    const pts: Vec3[] = [from];
    if (jarLocal(from).s < JAR.L + 0.05) pts.push([OUTSIDE[0] + 0.1, OUTSIDE[1] - 0.15, JAR.zc + 0.35]);
    pts.push(OUTSIDE, MOUTH, INSIDE);
    return pts;
  }
  along(pts: readonly Vec3[], e: number): Vec3 {
    const L: number[] = [];
    let tot = 0;
    for (let i = 1; i < pts.length; i++) { L.push(v3.len(v3.sub(pts[i]!, pts[i - 1]!))); tot += L[i - 1]!; }
    let d = e * tot;
    for (let i = 0; i < L.length; i++) {
      if (d <= L[i]! || i === L.length - 1) return v3.lerp(pts[i]!, pts[i + 1]!, clamp(d / Math.max(L[i]!, 1e-6), 0, 1));
      d -= L[i]!;
    }
    return pts[pts.length - 1]!;
  }
  // things to go and look at
  pickRoam(crab: Crab | null): Roam {
    const t = this.t, rand = this.rand, K: [RoamKind, number, () => Omit<Roam, "phase" | "t0">][] = [];
    const add = (kind: RoamKind, w: number, make: () => Omit<Roam, "phase" | "t0">) => { if (kind !== this.lastKind) K.push([kind, w, make]); };
    add("rock", 3, () => {
      const ks = [0, 1, 2, 3, 5, 11].filter((k) => k !== this.roam?.rock), k = ks[Math.floor(rand() * ks.length)]!, [c, s] = ROCKS[k]!;
      const a0 = Math.atan2(this.p[1] - c[1], this.p[0] - c[0]), a = clamp(wrapAngle(a0 + Math.PI / 2) - Math.PI / 2, -Math.PI + 0.3, -0.3) * 0.6 + a0 * 0.4 + (rand() - 0.5) * 0.8, d: Vec3 = [Math.cos(a), Math.sin(a), 0];
      const g: Vec2 = [c[0] + d[0] * (s[0] + 0.24), c[1] + d[1] * (s[1] + 0.24)];
      return { kind: "rock", rock: k, goal: g, look: [c[0], c[1], c[2] + s[2] * 0.6], probe: () => rockPt(k, [d[0] + (rand() - 0.5) * 0.9, d[1] + (rand() - 0.5) * 0.9, 0.2 + rand() * 0.9]).p, dur: 3 + rand() * 1.8 };
    });
    add("sand", 2, () => {
      let g: Vec2 = [0, 0];
      for (let i = 0; i < 20; i++) {
        g = [-0.5 + rand() * 2.3, -0.35 + rand() * 0.9];
        if (!NEAR_ROCKS.some(([c, s]) => Math.hypot((g[0] - c[0]) / (s[0] + 0.3), (g[1] - c[1]) / (s[1] + 0.3)) < 1) && Math.hypot(g[0] - this.p[0], g[1] - this.p[1]) > 0.5) break;
      }
      const G = g;
      return { kind: "sand", goal: G, look: [G[0] + 0.2, G[1] - 0.1, 0], probe: () => [G[0] + (rand() - 0.3) * 0.5, G[1] + (rand() - 0.5) * 0.4, ground(G[0], G[1]) - 0.01], dig: true, dur: 2.6 + rand() * 1.5 };
    });
    add("jar", 1, () => {
      const s = 0.25 + rand() * 0.25, c = jarAt(s);
      return {
        kind: "jar", goal: [c[0], c[1]], z: JAR.zc + JAR.R + SIT_Z * 0.85, look: MOUTH,
        probe: () => { const ss = 0.1 + rand() * 0.65, a = (rand() - 0.5) * 2.2, cc = jarAt(ss); return [cc[0] - JAR.ax[1] * Math.sin(a) * (jarR(ss) + 0.02), cc[1] + JAR.ax[0] * Math.sin(a) * (jarR(ss) + 0.02), cc[2] + Math.cos(a) * (jarR(ss) + 0.02)]; },
        dur: 3.2 + rand() * 1.5,
      };
    });
    add("cruise", 1.2, () => { const g: Vec2 = [this.p[0] > 0.4 ? -0.5 + rand() * 0.6 : 0.9 + rand() * 0.9, -0.2 + rand() * 0.9]; return { kind: "cruise", goal: g, z: 0.62 + rand() * 0.25, swim: true, look: [g[0], g[1] - 0.6, 0.1], dur: 0.8 }; });
    if (this.parts.some((p) => p.state === "scattered")) add("collect", 2.4, () => ({ kind: "collect" }));
    if (this.collection >= 2 && this.collection < GARDEN.length) add("garden", 1, () => ({ kind: "garden" }));
    if (t - this.lastHome > 32) add("home", 1.4, () => ({ kind: "home" }));
    if (crab && crab.state === "WANDER" && t - this.lastHunt > 16 && Math.hypot(crab.p[0] - this.p[0], crab.p[1] - this.p[1]) < 1.9) add("crab", 3, () => ({ kind: "crab" }));
    let W = 0;
    for (const k of K) W += k[1];
    let r = rand() * W, pick = K[0]!;
    for (const k of K) { if ((r -= k[1]) <= 0) { pick = k; break; } }
    const R: Roam = { ...pick[2](), phase: "go", t0: t };
    this.lastKind = R.kind;
    return R;
  }
  freeSlot() {
    const used = new Set(this.parts.filter((p) => p.slot != null && p.state !== "claimed" && p.state !== "held").map((p) => p.slot));
    for (let i = 0; i < GARDEN.length; i++) if (!used.has(i)) return i;
    return Math.floor(this.rand() * GARDEN.length);
  }
  startFetch(p: Shell, t: number) { this.endProbe(); this.fetch = { part: p, phase: "go", t0: t, t1: t, was: p.state, slot: null, arm: null }; p.state = "claimed"; }

  update(dt: number, inp: OInput, reduced: boolean, crab: Crab | null) {
    const t = (this.t += dt), R = reduced, lamp = inp.lamp ?? null, rand = this.rand;
    const zMax = inp.zMax ?? Infinity;
    this.armTop = inp.armTop ?? Infinity;
    this.wall = inp.wall; this.box = inp.box;
    // ---- stop: to the centre of the sand, ease into the centre pose, hold it
    if (inp.stop && !this.stopping) this.beginStop(crab);
    else if (!inp.stop && this.stopping) this.endStop(crab);
    if (this.stopping) {
      this.stopT += dt;
      if (this.resting) { this.state = "RESTING"; return; }
      if (this.settle) {
        const S = this.settle, k = smooth(clamp((S.t += dt) / SETTLE, 0, 1));
        this.applyPose(S.from, this.restPose(), k);
        if (crab && S.crab) crab.blendRest(this.crabSpot, k, S.crab);
        this.state = "RESTING";
        if (k >= 1) { this.resting = true; this.settle = null; this.goal = this.p.slice(); this.pose = { kind: "perch", stiff: 1.05, wave: 0.3 }; }
        return;
      }
    }
    // ---- events
    if (inp.tapBody && !(this.den && this.den.phase === "enter")) { if (t - this.flashT < 2.5) { this.flashT = -9; if (!R) this.startRetreat(); } else this.flashT = t; }
    if (lamp) this.threatAt = [lamp[0], lamp[1], lamp[2]];
    if (inp.threat && !R) this.startRetreat();
    if (inp.drop) {
      const [x, y] = inp.drop;
      this.parts.push({ pos: [x, y, 1.15], vel: [0, 0, -0.04], rot: rand() * 6, rotv: (rand() - 0.5) * 5, tilt: 0.6, tiltv: 3 + rand() * 2, state: R ? "floor" : "falling", slot: null, size: 0.8 + rand() * 0.45, seed: rand() * 6, splash: 0 });
      if (R) { const p = this.parts[this.parts.length - 1]!; p.pos[2] = ground(x, y) + SHELL_Z(p.size); }
      if (this.parts.length > 24) { const i = this.parts.findIndex((p) => p.state === "scattered"); if (i >= 0) this.parts.splice(i, 1); }
    }
    for (const p of this.parts)
      if (p.state === "falling") {
        p.vel[2] = lerp(p.vel[2], -0.34, 1 - Math.exp(-dt * 1.4)); p.pos = v3.add(p.pos, v3.scale(p.vel, dt)); p.pos[0] += Math.sin(t * 2.2 + p.seed) * 0.06 * dt; p.rot += p.rotv * dt; p.tilt = Math.sin(t * p.tiltv + p.seed) * 0.6;
        const gz = ground(p.pos[0], p.pos[1]) + SHELL_Z(p.size);
        if (p.pos[2] <= gz) {
          p.pos[2] = gz; p.state = "floor"; p.tilt = 0; p.splash = 1;
          for (let i = 0; i < 16; i++) { const a = rand() * 6.28, s = 0.1 + rand() * 0.25; this.grains.push({ p: [p.pos[0], p.pos[1], gz], v: [Math.cos(a) * s, Math.sin(a) * s * 0.7, 0.15 + rand() * 0.25], life: 0, size: 0.4 + rand() * 0.6 }); }
        }
      }
    const B0 = this.frameB();
    let goal: number[] = this.goal, sitting = true, face = this.yaw.x, state = "ROAMING", mottle = 0.45, dark = 0, cloud = 0, look: readonly number[] | null = null, swim = false, kin = false;
    const pale = 0;
    let pose: Pose = this.pose;
    // ---- the lamp: it gets curious if the light lingers near it, then loses interest after a while
    const ld = lamp ? v3.len(v3.sub(lamp, this.p)) : 9;
    if (lamp && ld < 1.7 && (inp.lampSpeed || 0) < 900 && t > this.boredUntil) this.interest = Math.min(1, this.interest + dt * 0.9);
    else this.interest = Math.max(0, this.interest - dt * 0.6);
    // the text: it must leave; it loses interest in a light over the text for a while
    if (inp.leave) {
      if (this.touchArm) { this.release(this.touchArm); this.touchArm = null; }
      if (this.interest > 0) { this.boredUntil = t + 5; this.interest = 0; }
      if (this.roam && this.roam.kind === "cruise") this.roam = null;
    }
    const hunting = this.hunt && this.hunt.phase !== "stalk";
    let curious = !R && !!lamp && this.interest > 0.45 && !this.den && !this.fetch && !hunting && !this.stopping;
    if (curious) { this.curT += dt; if (this.curT > 11 && !this.touchArm) { this.boredUntil = t + 5; this.interest = 0; curious = false; } }
    else this.curT = Math.max(0, this.curT - dt * 2);
    if (lamp && ld < 1.6) look = lamp;
    // ---- den: going home, hiding, peeking out, coming out
    if (this.den) {
      const Q = this.den;
      kin = true; this.endProbe(); this.endSteps();
      if (Q.phase === "go") {
        kin = false; state = "HOMING"; goal = [OUTSIDE[0] + JAR.ax[0] * 0.08, OUTSIDE[1] + JAR.ax[1] * 0.08, JAR.zc + 0.02]; sitting = false; face = JAR_FACE + Math.PI; look = MOUTH; mottle = 0.6;
        if (v3.len(v3.sub(goal, this.p)) < 0.1 || R) { Q.phase = "enter"; Q.t0 = t; Q.from = [this.p[0], this.p[1], this.p[2]]; }
      }
      const HK = Q.hide.kind;
      if (Q.phase === "enter") {
        const pts = this.denPts(Q), L = pts.reduce((s, q, i) => (i ? s + v3.len(v3.sub(q, pts[i - 1]!)) : 0), 0), dur = Q.fast ? clamp(L / 2.6, 0.7, 1.5) : 2.2;
        const k = clamp((t - Q.t0) / dur, 0, 1), e = Q.fast ? 1 - Math.pow(1 - k, 2.4) : smooth(k), np = this.along(pts, e);
        this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np; state = Q.fast ? "JETTING" : "SQUEEZING IN"; mottle = Q.fast ? 0.3 : 0.7; face = Q.hide.kind === "jar" ? JAR_FACE : Q.hide.face;
        const back = v3.norm(v3.sub(this.along(pts, Math.max(0, e - 0.08)), this.along(pts, Math.min(1, e + 0.02))));
        pose = { kind: "trail", back: v3.len(back) > 0.5 ? back : [JAR.ax[0], JAR.ax[1], 0], stiff: 1.2, wave: Q.fast ? 0.25 : 0.5 };
        if (k >= 1 || R) { Q.phase = "hide"; Q.t0 = t; this.p = Q.hide.kind === "jar" ? [INSIDE[0], INSIDE[1], INSIDE[2]] : [...Q.hide.spot]; this.v = [0, 0, 0]; if (HK === "jar") this.lastHome = t; }
      } else if (Q.hide.kind === "rock") {
        // pressed flat against the rock's flank, arms spread over it; then the eyes come up over the edge
        const Hd = Q.hide, sp = Hd.spot;
        face = Hd.face; mottle = 0.9; look = look || [ROCKS[Hd.k]![0][0], ROCKS[Hd.k]![0][1] - 0.8, 0.3];
        while (this.hug.length < 3) {
          const tg = rockPt(Hd.k, [-Hd.out[0] * 0.2 + (rand() - 0.5) * 1.4, -Hd.out[1] * 0.2 + (rand() - 0.5) * 1.4, 0.6]).p, a = this.pickArm(tg, B0, this.hug);
          if (!a) break;
          a.mode = "explore"; a.target = v3.lerp(tg, v3.add(sp, v3.scale(Hd.out, -0.05)), 0.25 + 0.2 * rand()); this.hug.push(a);
        }
        if (Q.phase === "hide") {
          state = "HIDING"; this.p = [...sp]; this.v = [0, 0, 0]; pose = { kind: "perch", stiff: 1.05, wave: 0.18 };
          if (t - Q.t0 > (Q.fast ? 3.2 : 2) || R) { Q.phase = "peek"; Q.t0 = t; Q.peek = 2.2 + rand() * 1.5; }
        } else {
          const k = smooth(clamp((t - Q.t0) / 0.9, 0, 1)), np = v3.add(sp, v3.add(v3.scale(Hd.side, 0.07 * k), [0, 0, 0.06 * k]));
          this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np;
          state = "PEEKING"; pose = { kind: "perch", stiff: 1.05, wave: 0.3 };
          if (t - Q.t0 > (Q.peek ?? 0) + (lamp && ld < 0.9 ? 1.5 : 0) || R) { this.endHug(); this.den = null; this.roam = null; this.goal = this.p.slice(); }
        }
      } else if (Q.phase === "hide") {
        face = JAR_FACE; state = "HIDING"; dark = 0.35; mottle = 0.9; this.p = [INSIDE[0], INSIDE[1], INSIDE[2]]; this.v = [0, 0, 0]; pose = { kind: "tuck", stiff: 0.9, wave: 0.2 }; look = look || v3.add(MOUTH, [JAR.ax[0], JAR.ax[1], -0.1]);
        if ((t - Q.t0 > (Q.fast ? 3.4 : 1.6) || R) && !inp.hold) { Q.phase = "peek"; Q.t0 = t; Q.peek = (Q.fast ? 2.4 : 3) + rand() * 1.5; }
      } else if (Q.phase === "peek") {
        const k = smooth(clamp((t - Q.t0) / 1.2, 0, 1)), np = v3.lerp(INSIDE, PEEK, k);
        this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np; face = JAR_FACE + 0.22 * Math.sin((t - Q.t0) * 0.9) * k; state = "PEEKING"; mottle = 0.8; dark = 0.15;
        pose = { kind: "tuck", stiff: 0.9, wave: 0.35 }; look = look || v3.add(PEEK, [Math.cos(face) * 1.5, Math.sin(face) * 1.5 - 0.3, -0.25]);
        if (t - Q.t0 > (Q.peek ?? 0) + (lamp && ld < 1.2 ? 2 : 0) || R) { Q.phase = "exit"; Q.t0 = t; Q.toCentre = this.stopping; }
      } else if (Q.phase === "exit") {
        // stopping: it slides out and on to the centre of the sand in one move (3 s instead of the porch's 2.2)
        const end: Vec2 = Q.toCentre ? CENTRE : PORCH, dur = Q.toCentre ? 3 : 2.2;
        const pts: Vec3[] = [PEEK, OUTSIDE, [end[0], end[1], ground(end[0], end[1]) + SIT_Z]], k = clamp((t - Q.t0) / dur, 0, 1), np = this.along(pts, smooth(k));
        this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np; face = JAR_FACE; state = "EMERGING"; mottle = 0.6; pose = { kind: "perch", stiff: 1, wave: 0.45 };
        if (k >= 1 || R) { this.den = null; this.roam = null; this.goal = this.p.slice(); this.v = [0, 0, 0]; }
      }
      if (this.den && this.den.phase === "enter" && this.den.fast) {
        // plankton the jet disturbs: a rate, not a chance per frame
        this.jetAcc += JET_SPARKS * dt;
        while (this.jetAcc >= 1) { this.jetAcc -= 1; this.spark(this.p, 1, 0.08, v3.scale(this.v, -0.05)); }
      }
      if (this.den && this.den.phase !== "go") this.goal = this.p.slice();
    }
    if (!this.den || this.den.phase === "go") {
      // ---- a shell to fetch: something you dropped comes first
      if (!this.fetch && !this.den && !this.stopping) { const p = this.parts.find((q) => q.state === "floor"); if (p) { this.startFetch(p, t); this.roam = null; this.hunt = null; } }
      if (this.fetch && R) { const F = this.fetch, p = F.part, s = this.freeSlot(), [x, y] = GARDEN[s]!; p.state = "placed"; p.slot = s; p.pos = [x, y, ground(x, y) + SHELL_Z(p.size)]; this.fetch = null; }
      if (this.fetch) {
        const F = this.fetch, p = F.part;
        mottle = 0.75; cloud = 0.4; this.release(this.touchArm); this.touchArm = null; curious = false; this.endProbe();
        const near: Vec2 = [p.pos[0] + (this.p[0] > p.pos[0] ? 0.16 : -0.16), p.pos[1] + 0.1];
        if (F.phase === "go") {
          state = "FETCHING"; goal = [near[0], near[1]]; face = Math.atan2(p.pos[1] - this.p[1], p.pos[0] - this.p[0]); look = p.pos;
          if (Math.hypot(near[0] - this.p[0], near[1] - this.p[1]) < 0.16) { const arm = this.pickArm(p.pos) || this.arms[0]!; F.arm = arm; arm.mode = "reach"; arm.target = [p.pos[0], p.pos[1], p.pos[2]]; F.phase = "reach"; F.t1 = t; }
        } else if (F.phase === "reach") {
          const arm = F.arm!;
          state = "REACHING"; goal = [near[0], near[1]]; face = Math.atan2(p.pos[1] - this.p[1], p.pos[0] - this.p[0]); look = p.pos;
          if (v3.len(v3.sub(this.tip(arm), arm.target ?? p.pos)) < 0.07 || t - F.t1 > 3.5) { F.phase = "carry"; p.state = "held"; arm.mode = "carry"; F.t1 = t; F.slot = this.freeSlot(); }
        } else if (F.phase === "carry") {
          const arm = F.arm!, [sx, sy] = GARDEN[F.slot!]!, d0 = v3.norm([sx - MOUTH[0], sy - MOUTH[1], 0]);
          state = "CARRYING"; goal = [sx + d0[0] * 0.2, sy + d0[1] * 0.2]; arm.target = v3.add(B0.C, [0, 0, -0.06]); face = Math.atan2(sy - this.p[1], sx - this.p[0]); look = [sx, sy, 0];
          if (Math.hypot(goal[0]! - this.p[0], goal[1]! - this.p[1]) < 0.12 && t - F.t1 > 0.8) { arm.mode = "reach"; arm.target = [sx, sy, ground(sx, sy) + SHELL_Z(p.size)]; F.phase = "place"; F.t1 = t; }
        } else if (F.phase === "place") {
          const arm = F.arm!, [sx, sy] = GARDEN[F.slot!]!;
          state = "PLACING"; goal = this.goal; look = [sx, sy, 0];
          if (v3.len(v3.sub(this.tip(arm), arm.target ?? [sx, sy, 0])) < 0.07 || t - F.t1 > 3.5) {
            const stack = this.parts.filter((q) => q !== p && q.slot === F.slot && q.state === "placed").length;
            p.state = "placed"; p.slot = F.slot; p.pos = [sx, sy, ground(sx, sy) + SHELL_Z(p.size) + stack * 0.025]; p.rot = rand() * 6; this.release(arm); this.fetch = null; this.roam = null;
          }
        }
      } else if (curious && lamp) {
        // it swims over and hovers near the light, facing it; hold still and an arm reaches out to touch it
        state = "CURIOUS"; sitting = false; mottle = 0.8; cloud = 0.9; this.endProbe(); this.hunt = null;
        const aw = v3.sub(this.p, lamp); aw[2] = 0;
        const n = v3.len(aw) > 1e-3 ? v3.norm(aw) : [0.6, 0.6, 0];
        goal = [lamp[0] + n[0]! * 0.62, lamp[1] + n[1]! * 0.5 + 0.12, clamp(lamp[2] - 0.08, ground(lamp[0], lamp[1]) + SIT_Z, 0.95)]; face = Math.atan2(lamp[1] - this.p[1], lamp[0] - this.p[0]);
        if ((inp.still || 0) > 0.55 && ld < 1.25 && inp.touchOk !== false) {
          if (!this.touchArm) { this.touchArm = this.pickArm(lamp) || this.arms[0]!; this.touchT = t; }
          this.touchArm.mode = "touch"; this.touchArm.target = [lamp[0], lamp[1], lamp[2]]; state = "TOUCHING"; mottle = 0.95; cloud = 1;
          if (t - this.touchT > 6.5) { this.release(this.touchArm); this.touchArm = null; this.boredUntil = t + 4; this.interest = 0; }
        } else if (this.touchArm) { this.release(this.touchArm); this.touchArm = null; }
      } else {
        if (this.touchArm) { this.release(this.touchArm); this.touchArm = null; }
        if (R) { goal = [PORCH[0], PORCH[1]]; face = JAR_FACE; state = "RESTING"; this.endProbe(); this.roam = null; this.hunt = null; }
        else if (this.stopping) {
          // stop: crawl (or swim, from far) to the centre of the sand, then turn to face the viewer
          const dC = Math.hypot(CENTRE[0] - this.p[0], CENTRE[1] - this.p[1]);
          goal = [CENTRE[0], CENTRE[1]]; face = dC > 0.18 ? Math.atan2(CENTRE[1] - this.p[1], CENTRE[0] - this.p[0]) : CENTRE_YAW; state = "RETURNING";
        } else if (this.den && this.den.phase === "go") { /* heading home: the goal was set above */ }
        else if (this.hunt && crab) {
          const H = this.hunt, cp: Vec3 = [crab.p[0], crab.p[1], crab.z()], dx = cp[0] - this.p[0], dy = cp[1] - this.p[1], dd = Math.hypot(dx, dy);
          look = cp;
          if (H.phase === "stalk") {
            state = "STALKING"; mottle = 1; dark = 0.4; cloud = 0; face = Math.atan2(dy, dx); goal = [cp[0] - (dx / dd) * 0.4, cp[1] - (dy / dd) * 0.4]; H.slow = true;
            if (crab.state !== "WANDER" || t - H.t0 > 14) { this.hunt = null; this.lastHunt = t; this.roam = null; }
            else if (dd < 0.6) { H.phase = "pounce"; H.t0 = t; H.from = [this.p[0], this.p[1], this.p[2]]; const pv = crab.v; H.to = [cp[0] + pv[0] * 0.5, cp[1] + pv[1] * 0.5]; if (this.box) { const b = this.box(H.to[1], this.p[2]); H.to = [clamp(H.to[0], b.x0, b.x1), Math.max(H.to[1], b.y0)]; } H.spooked = false; }
          } else if (H.phase === "pounce") {
            const from = H.from!, to = H.to!, k = clamp((t - H.t0) / 0.75, 0, 1), e = smooth(k), gz = ground(to[0], to[1]) + SIT_Z * 0.85;
            const np: Vec3 = [lerp(from[0], to[0], e), lerp(from[1], to[1], e), lerp(from[2], gz, e) + Math.sin(Math.PI * k) * 0.3];
            kin = true;
            this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np; state = "POUNCING"; dark = 0.7 * Math.sin(Math.PI * k); mottle = 0.3; face = Math.atan2(to[1] - from[1], to[0] - from[0]);
            pose = { kind: "pounce", stiff: 1.4, wave: 0.15, open: Math.sin(Math.PI * Math.min(1, k * 1.3)) };
            if (!H.spooked && t - H.t0 > 0.22) { H.spooked = true; crab.flee(this.p, t); }
            if (k >= 1) { H.phase = "grope"; H.t0 = t; this.goal = this.p.slice(); }
          } else if (H.phase === "grope") {
            state = "FORAGING"; goal = this.goal; look = [this.p[0] + Math.cos(this.yaw.x) * 0.3, this.p[1] + Math.sin(this.yaw.x) * 0.3, 0]; mottle = 0.7;
            while (this.probe.length < 3) {
              const ah = v3.add(this.p, [Math.cos(this.yaw.x) * 0.4 + (rand() - 0.5) * 0.4, Math.sin(this.yaw.x) * 0.4 + (rand() - 0.5) * 0.4, -0.2]), a = this.pickArm(ah, B0, this.probe);
              if (!a) break;
              this.probe.push(a); a.mode = "explore"; a.target = null;
            }
            if (!H.nextT || t > H.nextT) {
              H.nextT = t + 0.45;
              for (const a of this.probe) { const ro = this.root(a, B0), rd = this.radial(a, B0); a.target = [ro[0] + rd[0] * 0.45 + (rand() - 0.5) * 0.25, ro[1] + rd[1] * 0.45 + (rand() - 0.5) * 0.25, ground(ro[0], ro[1]) + 0.01]; }
            }
            if (t - H.t0 > 1.8) { this.endProbe(); this.hunt = null; this.lastHunt = t; this.flashT = t; this.roam = null; }
          }
        } else {
          if (!this.roam) this.roam = this.pickRoam(crab);
          const Rm = this.roam;
          if (Rm.kind === "collect") {
            const p = this.parts.filter((q) => q.state === "scattered").sort((a, b) => Math.hypot(a.pos[0] - this.p[0], a.pos[1] - this.p[1]) - Math.hypot(b.pos[0] - this.p[0], b.pos[1] - this.p[1]))[0];
            this.roam = null;
            if (p) this.startFetch(p, t);
          } else if (Rm.kind === "garden") {
            const ps = this.parts.filter((q) => q.state === "placed"), p = ps[Math.floor(rand() * ps.length)];
            this.roam = null;
            if (p) { this.startFetch(p, t); this.fetch!.was = "placed"; p.slot = null; }
          } else if (Rm.kind === "home") { this.roam = null; this.den = { phase: "go", t0: t, fast: false, hide: { kind: "jar" } }; }
          else if (Rm.kind === "crab") { this.roam = null; this.hunt = { phase: "stalk", t0: t }; }
          else {
            const G = Rm.goal!;
            goal = Rm.z != null ? [G[0], G[1], Rm.z] : [G[0], G[1]]; look = look || Rm.look || null; swim = !!Rm.swim;
            if (Rm.phase === "go") {
              state = Rm.kind === "cruise" ? "CRUISING" : "EXPLORING"; face = Math.atan2(G[1] - this.p[1], G[0] - this.p[0]);
              if (Rm.kind === "cruise") sitting = false;
              if (Math.hypot(G[0] - this.p[0], G[1] - this.p[1]) < (Rm.kind === "cruise" ? 0.25 : 0.12) || t - Rm.t0 > 14) { Rm.phase = "probe"; Rm.t0 = t; if (Rm.look) face = Math.atan2(Rm.look[1] - this.p[1], Rm.look[0] - this.p[0]); }
            } else {
              state = Rm.kind === "cruise" ? "CRUISING" : Rm.dig ? "DIGGING" : "PROBING"; face = Rm.look ? Math.atan2(Rm.look[1] - this.p[1], Rm.look[0] - this.p[0]) : face;
              // now and then it turns to look at you
              if ((t - Rm.t0) % 5.5 > 3.6 && Rm.kind !== "cruise") { face = -Math.PI / 2 + 0.3 * Math.sin(t * 0.4); look = [this.p[0], this.p[1] - 3, 0.7]; }
              if (Rm.probe) {
                while (this.probe.length < 2) { const tg = Rm.probe(), a = this.pickArm(tg, B0, this.probe); if (!a) break; a.mode = "explore"; a.target = tg; a.reT = t + 0.9 + rand() * 0.8; this.probe.push(a); }
                for (const a of this.probe)
                  if (t > a.reT) {
                    a.target = Rm.probe(); a.reT = t + 0.9 + rand() * 0.9;
                    if (Rm.dig && rand() < 0.8) {
                      const T = this.tip(a);
                      for (let i = 0; i < 6; i++) { const an = rand() * 6.28, s = 0.08 + rand() * 0.15; this.grains.push({ p: [T[0], T[1], ground(T[0], T[1]) + 0.01], v: [Math.cos(an) * s, Math.sin(an) * s, 0.12 + rand() * 0.2], life: 0, size: 0.4 + rand() * 0.5 }); }
                    }
                  }
              }
              if (t - Rm.t0 > (Rm.dur ?? 0)) { this.endProbe(); this.roam = null; }
            }
          }
        }
      }
      this.goal = goal;
      // the light glances off a shell, a worm closes: it looks
      const fk = t - this.flashT;
      if (fk < 2) { state = "DISPLAY"; mottle = 0.25; cloud = 1; dark = sstep(0, 0.2, fk) * (1 - sstep(1.4, 2, fk)) * 0.9; }
      // ---- the body: crawls on its arms near the ground, swims in pulses of the mantle and web over longer distances
      if (!kin) {
        const gz = ground(goal[0]!, goal[1]!), g3: Vec3 = [goal[0]!, goal[1]!, goal[2] != null ? goal[2] : gz + SIT_Z];
        // the text's ceiling: outside a visit the body stays in the band (06 section 3)
        if (g3[2] > zMax) g3[2] = Math.max(zMax, gz + SIT_Z * 0.9);
        // the card's frame: it turns back short of where the frame cannot follow it (06, after founder review); a stop's centre is always in frame
        if (this.box && !this.stopping) {
          const b = this.box(g3[1], g3[2]), x0 = b.x0 + TURN, x1 = b.x1 - TURN;
          g3[0] = x0 < x1 ? clamp(g3[0], x0, x1) : (b.x0 + b.x1) / 2;
          if (g3[1] < b.y0 + TURN * 0.5) g3[1] = b.y0 + TURN * 0.5;
          else if (b.y1 > b.y0 + TURN && g3[1] > b.y1 - TURN * 0.5) g3[1] = b.y1 - TURN * 0.5;
          { const ex = g3[0] - CENTRE[0], ey = g3[1] - CENTRE[1], e = Math.hypot(ex, ey), lim = CARD_RANGE - TURN; if (e > lim) { g3[0] = CENTRE[0] + (ex / e) * lim; g3[1] = CENTRE[1] + (ey / e) * lim; } }
        }
        const d = v3.sub(g3, this.p), dist = v3.len(d), dh = Math.hypot(d[0], d[1]);
        // stopping: it swims home (at most the prototype's swimming speed, 0.5), and settles on the sand at the centre
        swim = swim || !sitting || dh > 0.85 || this.stopping;
        if (swim && sitting && dh > 0.85) { const lift = Math.min(0.42, dh * 0.3); d[2] += lift; } // a long way: up off the sand and swim
        if (R) { this.p = [g3[0], g3[1], g3[2]]; this.v = [0, 0, 0]; this.contract = 0; }
        else {
          const period = swim ? (dist > 0.35 ? 2.2 : 3.2) : 4;
          this.pulsePh = (this.pulsePh + dt / period) % 1;
          const amp = 0.38 + 0.62 * Math.min(1, dist * 2.5), c = swim ? (this.pulsePh < 0.3 ? amp * Math.sin((Math.PI * this.pulsePh) / 0.3) : 0) : 0;
          this.contract = lerp(this.contract, c, 1 - Math.exp(-dt * 14));
          const dir = dist > 1e-4 ? v3.scale(d, 1 / dist) : [0, 0, 0];
          let acc = v3.add(v3.scale(d, swim ? 1.1 : 2.2), v3.scale(this.v, swim ? -1.7 : -3.2));
          acc = v3.add(acc, v3.scale(dir, this.contract * 1.3 * Math.min(1, dist * 2.5)));
          if (swim) acc[2] += 0.04 * Math.sin(t * 0.7) - this.contract * 0.03;
          if (this.stopping) {
            // stop: a steady approach that closes in firmly, so it is home within the 4 s (or 6 s from the jar)
            const want = dist > 1e-4 ? v3.scale(d, Math.min(STOP_SWIM, dist * STOP_GAIN) / dist) : [0, 0, 0];
            this.v = v3.lerp(this.v, want, 1 - Math.exp(-dt * 5));
          } else {
            this.v = v3.add(this.v, v3.scale(acc, dt));
            const cap = swim ? 0.5 : this.hunt ? 0.1 : 0.2, sp = v3.len(this.v);
            if (sp > cap) this.v = v3.scale(this.v, cap / sp);
          }
          this.p = v3.add(this.p, v3.scale(this.v, dt));
        }
        // obstacles: rocks and the jar push the body aside; the sand holds it up
        pushRocks(this.p, 0.25);
        {
          const J = jarLocal(this.p);
          if (J.s > -0.2 && J.s < JAR.L + 0.02 && J.rl < jarR(clamp(J.s, 0, JAR.L)) + 0.25) {
            const W = jarR(clamp(J.s, 0, JAR.L)) + 0.25, rv = J.rl > 1e-3 ? J.rv : [0, 0, 1], k = W / Math.max(J.rl, 1e-3), c = jarAt(J.s);
            if (J.s > JAR.L - 0.12 && J.rl < JAR.Rn) { this.p[0] += JAR.ax[0] * (JAR.L + 0.02 - J.s); this.p[1] += JAR.ax[1] * (JAR.L + 0.02 - J.s); }
            else this.p = [c[0] + rv[0]! * k, c[1] + rv[1]! * k, c[2] + rv[2]! * k];
          }
        }
        if (this.p[2] > zMax) { this.p[2] = zMax; if (this.v[2] > 0) this.v[2] = 0; }
        this.p[2] = Math.max(this.p[2], ground(this.p[0], this.p[1]) + SIT_Z * 0.9);
        this.p[0] = clamp(this.p[0], BOUND.x0, BOUND.x1); this.p[1] = clamp(this.p[1], BOUND.y0, BOUND.y1);
        if (this.box && !this.stopping) this.inBox(dt);
        const dd =v3.len(v3.sub(g3, this.p));
        this.perched = sitting && !swim && dd < 0.06 && v3.len(this.v) < 0.08;
        const tv = v3.len([this.v[0], this.v[1], 0]) > 0.03 ? v3.norm([this.v[0], this.v[1], 0]) : null;
        pose = fk < 2 ? { kind: this.perched || !swim ? "perch" : "swim", c: 0.6, stiff: 1, wave: 0.4 } : !swim ? { kind: "perch", tv: dd > 0.08 ? tv : null, stiff: 1.05, wave: 0.3 } : { kind: "swim", c: this.contract, stiff: 1, wave: 0.7 };
        // crawling: the arms on the leading side reach ahead in turn, grip, and the body is drawn after them
        if (!swim && dd > 0.08 && tv && !R) {
          for (const s of this.steps.slice()) {
            const ro = this.root(s.arm, B0), to = v3.sub(s.arm.target ?? ro, ro);
            if (t - s.t0 > 1.3 || Math.hypot(to[0], to[1]) < s.arm.L * 0.25 || to[0] * tv[0] + to[1] * tv[1] < -0.05 || s.arm.mode !== "step") { if (s.arm.mode === "step") this.release(s.arm); this.steps.splice(this.steps.indexOf(s), 1); }
          }
          if (this.steps.length < 2 && t > this.nextStep) {
            let best: OArm | null = null, bd = -9;
            for (const a of this.arms) {
              if (!this.free(a) || this.steps.some((s) => s.arm === a) || a === this.lastStep) continue;
              const rd = this.radial(a, B0), sc = rd[0] * tv[0] + rd[1] * tv[1] + rand() * 0.5;
              if (sc > bd) { bd = sc; best = a; }
            }
            if (best && bd > 0.1) {
              const ro = this.root(best, B0), rd = this.radial(best, B0), hd = v3.norm([rd[0] * 0.5 + tv[0] * 0.8, rd[1] * 0.5 + tv[1] * 0.8, 0]), tg: Vec3 = [ro[0] + hd[0] * best.L * 0.6, ro[1] + hd[1] * best.L * 0.6, 0];
              tg[2] = ground(tg[0], tg[1]) + 0.012; best.mode = "step"; best.target = tg; this.steps.push({ arm: best, t0: t }); this.lastStep = best; this.nextStep = t + 0.42;
            }
          }
        } else if (this.steps.length) this.endSteps();
      }
    }
    // kinematic paths (the pounce's arc) keep under the ceiling too
    if (kin && this.p[2] > zMax) this.p[2] = Math.max(zMax, ground(this.p[0], this.p[1]) + SIT_Z * 0.85);
    if (kin && !this.den && this.box) this.inBox(dt);
    this.state = state; this.pose = pose;
    // ---- orientation: eyes toward what it wants; the mantle leads when it travels fast (jet swimming is mantle first)
    this.yaw.set(this.yaw.x + wrapAngle(face - this.yaw.x), this.den && this.den.fast ? 9 : 1.6, 1);
    const f0 = this.facing(), sp = v3.len(this.v);
    let mT =
      pose.kind === "tuck" ? v3.norm(v3.add(v3.scale(f0, -1), v3.scale(UP, 0.1))) : pose.kind === "perch" ? v3.norm(v3.add(v3.scale(UP, 1), v3.scale(f0, -0.3))) : pose.kind === "pounce" ? v3.norm(v3.add(UP, v3.scale(f0, -0.35))) : v3.norm(v3.add(UP, v3.scale(f0, -0.48)));
    if (sp > 0.12 && pose.kind !== "tuck") mT = v3.norm(v3.add(mT, v3.scale(v3.norm(this.v), (sp - 0.12) * 2.6)));
    if (this.den && this.den.phase === "exit" && jarLocal(this.p).s < JAR.L + 0.28) mT = v3.norm([-JAR.ax[0], -JAR.ax[1], 0.1 + 0.6 * sstep(JAR.L + 0.05, JAR.L + 0.28, jarLocal(this.p).s)]); // it slides out face first, the mantle following through the mouth
    if (pose.kind === "trail" && this.den && this.den.phase === "enter" && this.den.hide.kind === "jar") mT = v3.norm([-JAR.ax[0] + this.v[0] * 0.3, -JAR.ax[1] + this.v[1] * 0.3, 0.12]);
    this.m = R ? mT : v3.norm(v3.lerp(this.m, mT, 1 - Math.exp(-dt * (this.den && this.den.fast ? 10 : pose.kind === "pounce" ? 6 : 1.8))));
    // ---- colour, breath; squeezing through the neck of the jar
    this.dark.set(dark); this.pale.set(pale); this.mottle.set(mottle); this.cloud.set(cloud); this.breath.set(R ? 0 : 1); this.live.set(R ? 0 : 1);
    const Jb = jarLocal(this.p), inNeck = Jb.s > 0.5 && Jb.s < JAR.L + 0.12 && Jb.rl < JAR.R;
    this.sq.set(inNeck ? 0.72 : Jb.s < JAR.L && Jb.rl < JAR.R ? 0.86 : 1);
    for (const s of [this.sq, this.yaw, this.dark, this.pale, this.mottle, this.cloud, this.breath, this.live]) { if (R) s.snap(); else s.step(dt); }
    this.cloudPh += dt * this.cloud.x;
    // camouflage: in cover it takes on the colour and texture of what it hides in
    const Dn = this.den, inCover = !!Dn && Dn.phase !== "go" && Dn.phase !== "exit" && (Dn.fast || Dn.phase !== "enter"), ct = inCover ? (Dn!.fast ? 1 : 0.7) : 0;
    if (inCover) this.camoKind = Dn!.hide.kind === "rock" ? 1 : 2;
    this.camo.set(ct, ct > this.camo.x ? 5 : 1.4, 1);
    if (R) this.camo.snap(); else this.camo.step(dt);
    // ---- gaze
    this.gazeT = look ? v3.norm(v3.sub(look, this.p)) : v3.norm([f0[0], f0[1] - 0.5, -0.12]);
    this.gaze = R ? this.gazeT : v3.norm(v3.lerp(this.gaze, this.gazeT, 1 - Math.exp(-dt * 7)));
    // ---- arms
    const B = this.frameB();
    for (const arm of this.arms) this.simulate(arm, dt, B, pose, R);
    this.separate();
    for (const p of this.parts)
      if (p.state === "held" && this.fetch?.arm) { const T = this.tip(this.fetch.arm); p.pos = [T[0], T[1], Math.max(ground(T[0], T[1]) + SHELL_Z(p.size), T[2] - 0.015)]; p.rot += dt * 0.5; p.tilt = 0.4; }
    // stopping: what the jet stirred up clears twice as fast, so the stop is done in time
    const age = this.stopping ? 2 : 1;
    for (const g of this.grains) {
      g.life += dt * age; g.v = v3.scale(g.v, Math.exp(-dt * 2.2)); g.v[2] -= 0.5 * dt; g.p = v3.add(g.p, v3.scale(g.v, dt));
      const gz = ground(g.p[0], g.p[1]) + 0.004;
      if (g.p[2] < gz) { g.p[2] = gz; g.v = [0, 0, 0]; }
    }
    this.grains = this.grains.filter((g) => g.life < 3 && !R);
    for (const k of this.inks) { k.life += dt * age; k.p = v3.add(k.p, v3.scale(k.v, dt)); k.v = v3.scale(k.v, Math.exp(-dt * 0.6)); }
    this.inks = this.inks.filter((k) => k.life < 4.5 && !R);
    for (const s of this.sparks) { s.life += dt * age; s.p = v3.add(s.p, v3.scale(s.v, dt)); s.v = v3.scale(s.v, Math.exp(-dt * 1.5)); }
    this.sparks = this.sparks.filter((s) => s.life < s.max && !R);
    if (t > this.nextBlink && !R && !this.stopping) { this.blinkT = t; this.nextBlink = t + 3 + rand() * 5; }
    const bk = (t - this.blinkT) / 0.24;
    this.blink = bk >= 0 && bk < 1 ? Math.sin(Math.PI * bk) * 0.95 : this.den && this.den.phase === "hide" ? 0.35 : 0;
    this.pupil.set(clamp(0.18 + this.dark.x * 0.7 + this.pale.x * 0.4 - (lamp ? clamp(1.3 - ld, 0, 1) * 0.25 : 0) + (this.hunt ? 0.2 : 0), 0, 1));
    if (R) this.pupil.snap(); else this.pupil.step(dt);
    // stop: once there (and the ink and plankton have cleared), ease into the centre pose
    if (this.stopping && !this.den && !this.settle && !R) {
      const dC = Math.hypot(CENTRE[0] - this.p[0], CENTRE[1] - this.p[1]), crabNear = !crab || Math.hypot(crab.p[0] - this.crabSpot[0], crab.p[1] - this.crabSpot[1]) < 0.3 || this.stopT > 3;
      if (dC < 0.1 && v3.len(this.v) < 0.25 && !this.inks.length && !this.sparks.length && !this.grains.length && this.blink === 0 && crabNear) this.settle = { t: 0, from: this.poseOf(), crab: crab ? crab.pose() : null };
    }
  }

  // arms slide past one another instead of passing through: matching points of every pair of arms keep a little apart
  separate() {
    const A = this.arms;
    for (let i = 4; i < NP; i += 1) {
      const r = AR[i]! * 2.1;
      for (let a = 0; a < 8; a++)
        for (let b = a + 1; b < 8; b++)
          for (let jj = 0; jj < 2; jj++) {
            const j = jj ? i - 2 : i, p = A[a]!.pts[i], q = A[b]!.pts[j];
            if (!p || !q) continue;
            const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (L < r && L > 1e-6) { const c = ((r - L) / L) * 0.5; p[0] += dx * c; p[1] += dy * c; p[2] += dz * c; q[0] -= dx * c; q[1] -= dy * c; q[2] -= dz * c; }
          }
    }
  }

  // where each segment of an arm would like to point, for the current pose; a travelling ripple runs root to tip
  poseDir(arm: OArm, u: number, B: Frame, pose: Pose): Vec3 {
    const rd = this.radial(arm, B), m = B.m;
    let d: Vec3;
    if (pose.kind === "perch") {
      const t = this.t, tv = pose.tv, coil = arm.vc * (tv ? 0.55 : 1) * (1 + 0.45 * Math.sin(t * 0.25 + arm.phase));
      let h = v3.norm([rd[0], rd[1], 0]);
      if (tv) h = v3.norm(v3.add(h, v3.scale(tv, 0.35)));
      const rh = rot(h, UP, arm.vs + 0.12 * Math.sin(t * 0.23 + arm.phase * 2)), cu = arm.curl0 * coil * (Math.pow(u, 1.7) * 2.6 + sstep(0.75, 1, u) * 1.6), rr = rot(rh, UP, cu);
      d = u < 0.14 ? v3.norm(v3.add(v3.scale(rr, 0.55), [0, 0, -1])) : v3.norm(v3.add(rr, [0, 0, -0.3 + arm.lift0 * 1.6 * sstep(0.72, 1, u)]));
    } else if (pose.kind === "swim") {
      const th = lerp(0.18, 0.95, Math.pow(u, 0.9)), open = v3.norm(v3.add(v3.add(v3.scale(rd, Math.cos(th)), v3.scale(m, -Math.sin(th))), v3.scale(rd, 0.42 * sstep(0.62, 1, u))));
      const closed = v3.norm(v3.add(v3.scale(m, -1), v3.scale(rd, 0.3 * (1 - u) + 0.16 * sstep(0.7, 1, u))));
      d = v3.norm(v3.lerp(open, closed, (pose.c ?? 0) * 0.8));
    } else if (pose.kind === "pounce") {
      const o = pose.open ?? 0, spread = v3.norm(v3.add(v3.scale(rd, 1), v3.scale(m, -0.2 - 0.5 * u * (1 - o)))), down = v3.norm(v3.add(v3.scale(rd, 0.3), [0, 0, -1]));
      d = v3.norm(v3.lerp(spread, down, sstep(0.6, 1, u) * 0.7 + (1 - o) * 0.3));
    } else if (pose.kind === "trail") d = v3.norm(v3.add(pose.back ?? [1, 0, 0], v3.scale(rd, 0.1 * (1 - u))));
    else {
      // in the jar: arms coil along the glass, some spill out of the mouth
      const base = v3.norm(v3.add(v3.add(v3.scale(rd, 0.5), v3.scale(m, -0.9)), [0, 0, -0.5 * sstep(0, 0.35, u)]));
      d = rot(base, UP, arm.curl0 * arm.vc * (Math.pow(u, 1.8) * 2.4 + 0.3 * Math.sin(this.t * 0.3 + arm.phase)));
    }
    const A = pose.wave * 0.5 * u * this.live.x;
    if (A > 1e-3) {
      let pa = v3.cross(d, m);
      pa = v3.len(pa) < 1e-4 ? v3.cross(d, [1, 0, 0]) : pa;
      pa = v3.norm(pa);
      const pb = v3.cross(d, pa), t = this.t;
      d = v3.norm(v3.add(d, v3.add(v3.scale(pa, A * Math.sin(t * 0.85 - u * 6 + arm.phase)), v3.scale(pb, A * 0.6 * Math.cos(t * 0.6 - u * 5 + arm.phase * 1.3)))));
    }
    return d;
  }

  // an arm is a free chain in water: each segment is only nudged toward its pose direction (firmly at the root, barely at the tip),
  // so the body's motion, drag and weight shape it; a reaching tip is drawn to its target; sand, rocks, the body and the jar's glass push back
  simulate(arm: OArm, dt: number, B: Frame, pose: Pose, R: boolean) {
    const n = NP, seg = arm.L / (n - 1), root = this.root(arm, B);
    if (!arm.P || !arm.Q) {
      const P0: Vec3[] = [root];
      for (let i = 1; i < n; i++) P0.push(v3.add(P0[i - 1]!, v3.scale(this.poseDir(arm, i / (n - 1), B, pose), seg)));
      arm.P = P0; arm.Q = P0.map((p) => [p[0], p[1], p[2]]);
    }
    const P = arm.P, Q = arm.Q;
    if (!R && dt <= 0) { arm.pts = P; return; }
    // sub-steps of about 1/180 s (3 per 60 Hz frame, as the prototype) whatever the frame's length
    const sub = R ? 12 : Math.max(1, Math.round(dt * SUB_RATE)), h = R ? 1 / 60 : dt / sub, drag = Math.exp(-h / 0.45), grav = 0.3 * h * h;
    if (!arm.ji || !arm.js) { arm.ji = P.map((p) => { const J = jarLocal(p); return J.s > 0 && J.s < JAR.L && J.rl < jarR(J.s); }); arm.js = P.map((p) => jarLocal(p).s); }
    const ji = arm.ji, js = arm.js;
    const reach = arm.mode !== "rest" && arm.target ? arm.target : null, blob0 = 0.15 * OS * this.sq.x, blob1 = 0.1 * OS * this.sq.x;
    const stiff = pose.stiff * (reach ? 0.55 : 1), D: Vec3[] = [], K: number[] = [], ground0 = pose.kind === "perch" || pose.kind === "tuck";
    for (let i = 1; i < n; i++) { const u = i / (n - 1); D[i] = this.poseDir(arm, u, B, pose); K[i] = 1 - Math.exp(-h * (5.5 * Math.pow(1 - u, 1.6) + 0.4) * stiff); }
    const nearRock: number[] = [];
    for (const [c, s] of NEAR_ROCKS) if (Math.hypot(c[0] - B.H[0], c[1] - B.H[1]) < Math.max(s[0], s[1]) + arm.L + 0.2) nearRock.push(c[0], c[1], c[2], s[0], s[1], s[2]);
    const ox = JAR.o[0], oy = JAR.o[1], ax = JAR.ax[0], ay = JAR.ax[1], armTop = this.armTop, wall = this.wall;
    const JB = jarLocal(B.H), bodyIn = JB.s > 0 && JB.s < JAR.L && JB.rl < jarR(JB.s);
    const j04 = jarAt(0.4), jarNear = JB.s < JAR.L + arm.L + 0.2 && Math.hypot(B.H[0] - j04[0], B.H[1] - j04[1]) < arm.L + 0.8;
    const wk = arm.mode === "step" ? [5, 3, 1.6, 0.8, 0.4] : [3.6, 2, 1.2, 0.7, 0.35];
    for (let s = 0; s < sub; s++) {
      // time-corrected Verlet: the last displacement is scaled to this sub-step's length
      const tc = R || arm.hPrev <= 0 ? 1 : Math.min(2, h / arm.hPrev);
      arm.hPrev = h;
      P[0] = [root[0], root[1], root[2]]; Q[0] = [root[0], root[1], root[2]];
      for (let i = 1; i < n; i++) {
        const p = P[i]!, q = Q[i]!, k = drag * tc, vx = (p[0] - q[0]) * k, vy = (p[1] - q[1]) * k, vz = (p[2] - q[2]) * k;
        q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; p[0] += vx; p[1] += vy; p[2] += vz - grav;
      }
      for (let i = 1; i < n; i++) {
        const d = D[i]!, k = K[i]!, p = P[i]!, a = P[i - 1]!;
        p[0] += (a[0] + d[0] * seg - p[0]) * k; p[1] += (a[1] + d[1] * seg - p[1]) * k; p[2] += (a[2] + d[2] * seg - p[2]) * k;
      }
      if (reach) {
        const T = reach, back = v3.norm(v3.sub(P[n - 6]!, T));
        for (let j = 0; j < 5; j++) {
          const p = P[n - 1 - j]!, w = 1 - Math.exp(-h * wk[j]!), tx = T[0] + back[0] * seg * j, ty = T[1] + back[1] * seg * j, tz = T[2] + back[2] * seg * j;
          p[0] += (tx - p[0]) * w; p[1] += (ty - p[1]) * w; p[2] += (tz - p[2]) * w;
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < n - 1; i++) {
          const a = P[i]!, b = P[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, c = (L - seg) / L;
          if (i === 0) { b[0] -= dx * c; b[1] -= dy * c; b[2] -= dz * c; }
          else { const hc = c * 0.5; a[0] += dx * hc; a[1] += dy * hc; a[2] += dz * hc; b[0] -= dx * hc; b[1] -= dy * hc; b[2] -= dz * hc; }
        }
        // (the collisions below are the prototype's, written out without allocations: this loop runs ~2000 times a frame)
        for (let i = 2; i < n; i++) {
          const p = P[i]!, r = AR[i]!;
          for (let b = 0; b < 2; b++) {
            const c = b ? B.H : B.bc, mm = (b ? blob1 : blob0) + r * 0.8, dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (L < mm && L > 1e-5) { const s2 = mm / L; p[0] = c[0] + dx * s2; p[1] = c[1] + dy * s2; p[2] = c[2] + dz * s2; }
          }
          const gz = ground(p[0], p[1]) + r + 0.004;
          if (p[2] < gz) { p[2] = gz; if (ground0 || arm.mode === "step") { const q = Q[i]!; q[0] = lerp(q[0], p[0], 0.5); q[1] = lerp(q[1], p[1], 0.5); } }
          if (p[2] > armTop) p[2] = Math.max(armTop, gz);
          if (wall) wall(p, r);
          for (let k6 = 0; k6 < nearRock.length; k6 += 6) {
            const m2 = r + 0.004, cx = nearRock[k6]!, cy = nearRock[k6 + 1]!, cz = nearRock[k6 + 2]!, ex = nearRock[k6 + 3]! + m2, ey = nearRock[k6 + 4]! + m2, ez = nearRock[k6 + 5]! + m2;
            const qx = (p[0] - cx) / ex, qy = (p[1] - cy) / ey, qz = (p[2] - cz) / ez, L = Math.sqrt(qx * qx + qy * qy + qz * qz);
            if (L < 1 && L > 1e-5) {
              p[0] = cx + (qx / L) * ex; p[1] = cy + (qy / L) * ey; p[2] = cz + (qz / L) * ez;
              const q = Q[i]!; q[0] = lerp(q[0], p[0], 0.3); q[1] = lerp(q[1], p[1], 0.3); q[2] = lerp(q[2], p[2], 0.3);
            }
          }
          // the jar's glass: a point inside stays inside and leaves only by the mouth; a point outside can't pass through the wall
          if (jarNear) {
            const ps = js[i]!, Js = (p[0] - ox) * ax + (p[1] - oy) * ay, rx = p[0] - (ox + ax * Js), ry = p[1] - (oy + ay * Js), rz = p[2] - JAR.zc, rl = Math.sqrt(rx * rx + ry * ry + rz * rz);
            if (!ji[i] && (i === 2 ? bodyIn : ji[i - 1]) && Js > 0.5 && Js < JAR.L && rl < jarR(Js) + 0.02) ji[i] = true; // its neighbour is inside: it came through the mouth with it
            if (ji[i]) {
              if (Js > JAR.L + 0.01) ji[i] = false;
              else {
                const W = jarR(clamp(Js, 0, JAR.L)) - 0.012 - r;
                if (rl > W && rl > 1e-5) { const k = W / rl; p[0] = ox + ax * Js + rx * k; p[1] = oy + ay * Js + ry * k; p[2] = JAR.zc + rz * k; }
                if (Js < 0.02 + r) { p[0] += ax * (0.02 + r - Js); p[1] += ay * (0.02 + r - Js); }
              }
            } else if (Js > -0.03 - r && Js <= JAR.L + 0.005) {
              const W = jarR(clamp(Js, 0, JAR.L)), Wo = W + JAR.lip * (Js > JAR.L - 0.04 ? 1 : 0.3) + r;
              if (ps > JAR.L && rl < JAR.Rn - r) ji[i] = true; // came in through the mouth
              else if (rl < Wo) {
                if (Js < 0.01) { const d = -0.03 - r - Js; p[0] += ax * d; p[1] += ay * d; }
                else if (rl > 1e-5) { const k = Wo / rl; p[0] = ox + ax * Js + rx * k; p[1] = oy + ay * Js + ry * k; p[2] = JAR.zc + rz * k; }
                else { p[0] = ox + ax * Js; p[1] = oy + ay * Js; p[2] = JAR.zc + Wo; }
              }
            }
            js[i] = (p[0] - ox) * ax + (p[1] - oy) * ay;
          }
        }
      }
    }
    if (R) for (let i = 0; i < n; i++) { const p = P[i]!; Q[i] = [p[0], p[1], p[2]]; }
    arm.pts = P;
  }
}
