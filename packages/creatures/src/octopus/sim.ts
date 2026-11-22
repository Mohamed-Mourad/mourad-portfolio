/*
  The octopus: its tank, its body, its arms and its behaviour, ported line for line from
  experiments/creatures/octopus/index.html (prototype 5). Card-mode additions (05-creatures-in-
  cards.md): `calm`, which scales all idle life and eases to 0 once it is home and nobody is
  there, so the card can stop; no blinks and no exploring while the card is not engaged.
*/
import { DEG, Spring, clamp, lerp, smooth, sstep, v3, wrapAngle, type Vec2, type Vec3 } from "../engine/math";

// ================================================================ the tank (1 unit = 0.4 m on the drawing)
// world: x right, y away from the viewer, z up. The front glass is the plane y = TANK.yF.
export const TANK = { x: 1.3, yF: -0.55, yB: 0.6, water: 1.18, top: 1.28 };
export const JAR = { y: 0.24, z: 0.2, x0: -1.22, x1: -0.8, neck: -0.72, mouth: -0.66, r: 0.2, rn: 0.145 };
export const DEN: Vec2 = [-0.2, 0.1];
export const INSIDE: Vec3 = [-0.76, 0.24, 0.2];
export const FACE = -72 * DEG;
export const SLOTS: Vec2[] = [[-0.48, -0.2], [-0.32, -0.32], [-0.1, -0.37], [-0.62, -0.06], [0.12, -0.33], [-0.64, -0.3], [-0.44, -0.42], [0.3, -0.22], [-0.2, -0.46], [-0.8, -0.16]];
export const ROCKS: [Vec3, Vec3][] = [[[0.86, 0.34, 0.06], [0.2, 0.15, 0.1]], [[1.06, 0.06, 0.04], [0.12, 0.09, 0.07]], [[0.58, 0.47, 0.05], [0.14, 0.1, 0.08]], [[-1.02, -0.3, 0.03], [0.09, 0.07, 0.05]], [[0.98, -0.32, 0.02], [0.06, 0.05, 0.035]]];

// ================================================================ the octopus
export const OS = 1.5; // the animal is drawn larger than life
// arms around the mouth, in order: angle from facing (deg), length, resting curl, tip lift, name
const ARMDEF = ([[-22, 0.82, 1.2, 0.5, "R1"], [-66, 0.94, -1.4, 0.3, "R2"], [-112, 0.98, 1.5, 0.25, "R3"], [-158, 0.9, -1.6, 0.3, "R4"],
  [158, 0.9, 1.6, 0.3, "L4"], [112, 0.98, -1.5, 0.25, "L3"], [66, 0.94, 1.4, 0.3, "L2"], [22, 0.82, -1.2, 0.5, "L1"]] as const).map(
  ([a, L, c, l, n]) => [a, L * OS, c, l, n] as const,
);
export const NP = 30; // points along each arm
export const armR = (u: number) => OS * (0.031 * Math.pow(1 - 0.95 * u, 1.7) + 0.0018 + 0.016 * Math.pow(Math.max(0, 1 - u / 0.12), 2));
const SIT_Z = 0.13 * OS;
const UP: Vec3 = [0, 0, 1];
// rotate v about the unit axis k by angle a
const rot = (v: Vec3, k: Vec3, a: number): Vec3 => {
  const c = Math.cos(a), s = Math.sin(a), d = v3.dot(k, v), x = v3.cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
};
/** Random calls one Octopus construction makes (8 arms × phase, vc, vs). */
export const ARM_RANDS = 24;
/** Card mode: seconds of arm simulation after construction before the primed still (measured). */
export const DRAPE = 7.5;
/** Card mode: the arms' time base at rest, in seconds. */
export const REST_AT = 12;

export type ArmMode = "rest" | "reach" | "carry" | "touch" | "explore";
export type OArm = {
  i: number; a: number; L: number; curl0: number; lift0: number; name: string; phase: number; vc: number; vs: number;
  mode: ArmMode; target: Vec3 | null; P: Vec3[] | null; Q: Vec3[] | null; pts: Vec3[];
};
export type PartState = "falling" | "floor" | "claimed" | "held" | "placed";
export type Part = { pos: Vec3; vel: Vec3; rot: number; rotv: number; state: PartState; seed: number; splash: number };
type Fetch = { part: Part; phase: "go" | "reach" | "carry" | "place"; t0: number; t1: number; arm: OArm | null; slot: Vec2 | null };
type Retreat = { phase: "jet" | "hide"; t0: number; from: Vec3; t1: number };
export type Pose = { kind: "perch" | "swim" | "trail" | "tuck"; stiff: number; wave: number; c?: number; back?: Vec3 };
type Grain = { p: Vec3; v: Vec3; life: number; size: number };
export type Body = { H: Vec3; m: Vec3; f: Vec3; r: Vec3; C: Vec3; nC: Vec3; mC: Vec3 };

export type OInput = {
  glass: Vec3 | null;
  touch: Vec3 | null;
  inside: boolean;
  hoverMax: number;
  tapBody?: boolean;
  threat?: boolean;
  drop?: Vec2;
  /** Card mode: whether the card is engaged (idle life, blinks and exploring only then). */
  engaged: boolean;
};

export class Octopus {
  p: Vec3 = INSIDE.slice() as Vec3;
  sq = new Spring(0.8, 5, 1);
  v: Vec3 = [0, 0, 0];
  yaw = new Spring(0, 2.2, 1);
  t = 0;
  state = "HIDING";
  m: Vec3 = v3.norm([-0.6, 0, 0.8]);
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
  parts: Part[] = [];
  grains: Grain[] = [];
  blink = 0;
  blinkT = -9;
  nextBlink = 3;
  pupil = new Spring(0.2, 5, 1);
  collection = 0;
  fetch: Fetch | null = null;
  touchArm: OArm | null = null;
  explore: { arm: OArm; until: number } | null = null;
  nextExplore = 7;
  flashT = -9;
  retreat: Retreat | null = { phase: "hide", t0: 0, from: INSIDE.slice() as Vec3, t1: -2.4 }; // the first thing you see: it peeks out of its jar and comes out
  pose!: Pose;
  // card mode
  readonly card: boolean;
  /** 0–1: how much idle life runs (always 1 on the stage). */
  calm = 1;
  private calmK = 1;
  /** The arms' time base: advances by dt·calm (equals t on the stage). */
  at = 0;
  /** Largest motion of any arm point in the last update (per substep at full calm, per frame while easing; 0 frozen). */
  armMotion = 0;
  /** Card mode: seconds the arms keep simulating in full after construction, to lie down on the sand. */
  drape = 0;

  constructor(
    private rand: () => number,
    card = false,
  ) {
    this.card = card;
    this.arms = ARMDEF.map(([a, L, c, l, name], i) => ({ i, a, L, curl0: c, lift0: l, name, phase: rand() * 6.28, vc: 0.55 + rand() * 0.9, vs: (rand() - 0.5) * 0.5, mode: "rest" as ArmMode, target: null, P: null, Q: null, pts: [] }));
    if (card) {
      // No entrance in the card: it starts at rest at the den, sitting, perched, in its rest colours.
      this.retreat = null;
      this.p = [DEN[0], DEN[1], SIT_Z];
      this.yaw = new Spring(FACE, 2.2, 1);
      const f0 = this.facing();
      this.m = v3.norm(v3.add(v3.scale(UP, 0.8), v3.scale(f0, -0.62)));
      this.perched = true;
      this.state = "RESTING";
      this.sq = new Spring(1, 5, 1);
      this.dark = new Spring(0, 8, 1);
      this.mottle = new Spring(0.45, 2, 1);
      this.pupil = new Spring(0.18, 5, 1);
      this.gaze = this.gazeT = v3.norm([f0[0], f0[1] - 0.5, -0.12]);
      this.calm = this.calmK = 0;
      this.drape = DRAPE;
      // The arms' coils at 12 s of life: the pose the prototype's card rests in once its entrance
      // is over (creatures-ref-octopus-rest.png), not the tight loops of time 0.
      this.at = REST_AT;
    }
    this.update(0.016, { glass: null, touch: null, inside: false, hoverMax: 0.6, engaged: false }, false);
    for (let k = 0; k < 40; k++) for (const a of this.arms) this.simulate(a, 1 / 60, this.frameB(), this.pose, false);
  }
  get busy() {
    return !!(this.retreat || this.fetch || this.touchArm || this.t - this.flashT < 2);
  }
  /** Card mode: perched at home with nothing to do. */
  get home() {
    return this.perched && !this.fetch && !this.touchArm && !this.retreat;
  }
  head() {
    return this.p;
  }
  facing(): Vec3 {
    return [Math.cos(this.yaw.x), Math.sin(this.yaw.x), 0];
  }
  // the body's frame: m runs from the head toward the tip of the mantle; f is where the eyes face; arms grow from the crown under the head
  frameB(): Body {
    const m = this.m, f0 = this.facing();
    let f = v3.sub(f0, v3.scale(m, v3.dot(f0, m)));
    f = v3.len(f) < 1e-4 ? v3.norm(v3.cross(m, [1, 0, 0])) : v3.norm(f);
    const r = v3.cross(f, m), H = this.p;
    return { H, m, f, r, C: v3.add(H, v3.scale(m, -0.055 * OS)), nC: v3.add(H, v3.scale(m, 0.075 * OS)), mC: v3.add(H, v3.scale(m, 0.2 * OS)) };
  }
  radial(arm: OArm, B: Body) {
    const a = arm.a * DEG;
    return v3.norm(v3.add(v3.scale(B.f, Math.cos(a)), v3.scale(B.r, Math.sin(a))));
  }
  root(arm: OArm, B: Body) {
    return v3.add(B.C, v3.scale(this.radial(arm, B), 0.05 * OS));
  }
  tip(arm: OArm): Vec3 {
    return arm.pts[NP - 1]!;
  }
  // high targets go to a side arm, so a reach never crosses the face
  pickArm(target: Vec3): OArm {
    const B = this.frameB();
    let best: OArm | null = null, bd = 9;
    for (const a of this.arms) {
      if (a.mode !== "rest") continue;
      const ro = this.root(a, B), dir = v3.norm(v3.sub(target, ro)), rd = this.radial(a, B);
      const d = 1 - v3.dot(dir, rd) + (target[2] > this.p[2] + 0.1 && Math.abs(a.a) < 40 ? 0.6 : 0);
      if (d < bd) { bd = d; best = a; }
    }
    return best || this.arms[0]!;
  }
  startRetreat() {
    if (this.retreat) return;
    const rand = this.rand;
    if (this.fetch) { const p = this.fetch.part; if (p.state === "held" || p.state === "claimed") { p.state = "floor"; p.pos[2] = 0.028; } this.fetch = null; }
    for (const a of this.arms) a.mode = "rest";
    this.touchArm = null; this.explore = null;
    this.retreat = { phase: "jet", t0: this.t, from: this.p.slice() as Vec3, t1: 0 };
    for (let i = 0; i < 70; i++) {
      const a = rand() * 6.28, r = rand() * 0.3, s = 0.2 + rand() * 0.6;
      this.grains.push({ p: [this.p[0] + Math.cos(a) * r, this.p[1] + Math.sin(a) * r * 0.7, 0.01], v: [Math.cos(a) * s * 0.6 + 0.35 + rand() * 0.3, Math.sin(a) * s * 0.4, 0.35 + rand() * 0.75], life: 0, size: 0.5 + rand() });
    }
  }

  update(dt: number, inp: OInput, reduced: boolean) {
    const t = (this.t += dt), R = reduced, rand = this.rand;
    // card mode: idle life runs only while engaged (05, section 2)
    const idleOK = !this.card || inp.engaged;
    this.at = this.card ? this.at + dt * this.calm : t;
    // ---- events
    if (inp.tapBody && !this.retreat) { if (t - this.flashT < 2.5) { this.flashT = -9; if (!R) this.startRetreat(); } else this.flashT = t; }
    if (inp.threat && !R) this.startRetreat();
    if (inp.drop) {
      const [x, y] = inp.drop;
      this.parts.push({ pos: [x, y, TANK.water - 0.04], vel: [0, 0, -0.05], rot: rand() * 6, rotv: (rand() - 0.5) * 6, state: R ? "floor" : "falling", seed: rand() * 6, splash: 1 });
      if (R) this.parts[this.parts.length - 1]!.pos[2] = 0.028;
    }
    for (const p of this.parts) {
      p.splash = Math.max(0, (p.splash || 0) - dt / 1.2);
      if (p.state === "falling") {
        p.vel[2] = lerp(p.vel[2], -0.45, 1 - Math.exp(-dt * 1.6)); p.pos = v3.add(p.pos, v3.scale(p.vel, dt)); p.pos[0] += Math.sin(t * 2.2 + p.seed) * 0.05 * dt; p.rot += p.rotv * dt;
        if (p.pos[2] <= 0.028) { p.pos[2] = 0.028; p.state = "floor"; p.rotv = 0; }
      }
    }
    // ---- behaviour: decide where the body wants to be
    const den: Vec3 = [DEN[0], DEN[1], SIT_Z];
    let goal: Vec3 = den, sitting = true, face = FACE, state = "RESTING", mottle = 0.45, dark = 0, pale = 0, cloud = 0;
    let pose: Pose;
    const B0 = this.frameB();
    if (this.retreat) {
      const Q = this.retreat, inside = INSIDE.slice() as Vec3;
      if (Q.phase === "jet") {
        const k = Math.min(1, (t - Q.t0) / 0.9), e = 1 - Math.pow(1 - k, 3), np = v3.lerp(Q.from, inside, e);
        this.v = v3.scale(v3.sub(np, this.p), 1 / Math.max(dt, 1e-3)); this.p = np; state = "JETTING"; pale = 0.9; mottle = 0.1;
        face = Math.atan2(Q.from[1] - inside[1], Q.from[0] - inside[0]); pose = { kind: "trail", back: v3.norm(v3.sub(Q.from, inside)), stiff: 1.2, wave: 0.25 };
        if (k >= 1 || R) { Q.phase = "hide"; Q.t1 = t; this.p = inside; this.v = [0, 0, 0]; }
      } else {
        face = 0; state = "HIDING"; dark = 0.35; mottle = 0.9; this.p = inside; this.v = [0, 0, 0]; pose = { kind: "tuck", stiff: 0.9, wave: 0.2 };
        if (t - Q.t1 > 3.6 || R) { this.retreat = null; state = "EMERGING"; }
      }
    } else {
      if (this.fetch && R) { const p = this.fetch.part, s = SLOTS[this.collection % SLOTS.length]!; p.state = "placed"; p.pos = [s[0], s[1], 0.028]; this.collection++; this.fetch = null; }
      if (!this.fetch) { const p = this.parts.find((p) => p.state === "floor"); if (p) { this.fetch = { part: p, phase: "go", t0: t, t1: 0, arm: null, slot: null }; p.state = "claimed"; this.endExplore(); } }
      if (this.fetch) {
        const F = this.fetch, p = F.part; mottle = 0.75; cloud = 0.5; sitting = false;
        if (this.touchArm) { this.touchArm.mode = "rest"; this.touchArm = null; }
        if (F.phase === "go") {
          state = "FETCHING"; goal = [p.pos[0] + 0.12, p.pos[1] + 0.12, 0.2 * OS]; face = Math.atan2(p.pos[1] - this.p[1], p.pos[0] - this.p[0]);
          if (v3.len(v3.sub(goal, this.p)) < 0.14) { F.arm = this.pickArm(p.pos); F.arm.mode = "reach"; F.arm.target = [p.pos[0], p.pos[1], 0.03]; F.phase = "reach"; F.t1 = t; }
        } else if (F.phase === "reach") {
          const arm = F.arm!;
          state = "REACHING"; goal = [p.pos[0] + 0.12, p.pos[1] + 0.12, 0.2 * OS]; face = Math.atan2(p.pos[1] - this.p[1], p.pos[0] - this.p[0]);
          if (v3.len(v3.sub(this.tip(arm), arm.target!)) < 0.07 || t - F.t1 > 4 || R) { F.phase = "carry"; p.state = "held"; arm.mode = "carry"; F.t1 = t; }
        } else if (F.phase === "carry") {
          const arm = F.arm!;
          state = "CARRYING"; goal = den; arm.target = v3.add(B0.C, [0, 0, -0.06]);
          if (v3.len(v3.sub(den, this.p)) < 0.06 && t - F.t1 > 1) { F.slot = SLOTS[this.collection % SLOTS.length]!; arm.mode = "reach"; arm.target = [F.slot[0], F.slot[1], 0.03]; F.phase = "place"; F.t1 = t; }
        } else if (F.phase === "place") {
          const arm = F.arm!, slot = F.slot!;
          state = "PLACING"; goal = den; sitting = true;
          if (v3.len(v3.sub(this.tip(arm), arm.target!)) < 0.07 || t - F.t1 > 4) {
            p.state = "placed"; p.pos = [slot[0], slot[1], 0.028 + 0.035 * Math.floor(this.collection / SLOTS.length)]; p.rot = rand() * 6;
            arm.mode = "rest"; this.collection++; this.fetch = null;
          }
        }
      } else if (inp.glass) { // curious: it swims over to you and hovers behind the glass, facing you
        const g = inp.glass; state = "CURIOUS"; sitting = false; mottle = 0.8; cloud = 0.9;
        goal = [clamp(g[0] * 0.92, -0.95, 0.95), TANK.yF + 0.5, clamp(g[2] - 0.12, 0.3, inp.hoverMax || 0.6)];
        face = Math.atan2(g[1] - this.p[1], g[0] - this.p[0]);
        if (inp.touch && v3.len(v3.sub(goal, this.p)) < 0.3) {
          if (!this.touchArm) this.touchArm = this.pickArm(inp.touch);
          this.touchArm.mode = "touch"; this.touchArm.target = [inp.touch[0], TANK.yF + 0.015, inp.touch[2]]; state = "TOUCHING"; mottle = 0.95;
        } else if (this.touchArm) { this.touchArm.mode = "rest"; this.touchArm = null; }
      } else if (this.touchArm) { this.touchArm.mode = "rest"; this.touchArm = null; }
      // resting at home, one arm now and then goes out to feel around the sand
      if (this.perched && !this.fetch && !this.touchArm && !R && idleOK) {
        if (!this.explore && t > this.nextExplore) {
          const arm = this.arms[Math.floor(rand() * 8)]!, rd = this.radial(arm, B0), d = arm.L * (0.8 + rand() * 0.3), ro = this.root(arm, B0);
          this.explore = { arm, until: t + 2.6 + rand() * 1.6 }; arm.mode = "explore";
          arm.target = [clamp(ro[0] + rd[0] * d, -TANK.x + 0.1, TANK.x - 0.1), clamp(ro[1] + rd[1] * d, TANK.yF + 0.1, TANK.yB - 0.1), 0.04 + (rand() < 0.35 ? 0.25 : 0)];
        }
        if (this.explore && t > this.explore.until) this.endExplore();
      } else if (this.explore && (!this.perched || !idleOK)) this.endExplore();
      const fk = t - this.flashT;
      if (fk < 2) { state = "DISPLAY"; mottle = 0.2; cloud = 0; if (fk < 0.3) pale = 1; else dark = 1 - sstep(1.4, 2, fk); }
      // ---- the body swims: soft steering plus pulses of the mantle and web, like a jellyfish
      const d = v3.sub(goal, this.p), dist = v3.len(d);
      if (R) { this.p = goal.slice() as Vec3; this.v = [0, 0, 0]; this.contract = 0; }
      else {
        const period = this.perched ? 5 : dist > 0.35 ? 2.4 : 3.4; this.pulsePh = (this.pulsePh + dt / period) % 1;
        const amp = 0.38 + 0.62 * Math.min(1, dist * 2.5), c = this.perched ? 0 : this.pulsePh < 0.3 ? amp * Math.sin((Math.PI * this.pulsePh) / 0.3) : 0;
        this.contract = lerp(this.contract, c, 1 - Math.exp(-dt * 14));
        const dir: Vec3 = dist > 1e-4 ? v3.scale(d, 1 / dist) : [0, 0, 0];
        let acc = v3.add(v3.scale(d, 1.1), v3.scale(this.v, -1.7)); acc = v3.add(acc, v3.scale(dir, this.contract * 1.3 * Math.min(1, dist * 2.5)));
        if (!sitting) acc[2] += 0.04 * Math.sin(t * 0.7) - this.contract * 0.03;
        this.v = v3.add(this.v, v3.scale(acc, dt)); const sp = v3.len(this.v); if (sp > 0.5) this.v = v3.scale(this.v, 0.5 / sp);
        this.p = v3.add(this.p, v3.scale(this.v, dt)); this.p[2] = Math.max(this.p[2], SIT_Z * 0.9);
        this.p[0] = clamp(this.p[0], -TANK.x + 0.3, TANK.x - 0.3); this.p[1] = clamp(this.p[1], TANK.yF + 0.25, TANK.yB - 0.25);
      }
      this.perched = sitting && dist < 0.06 && v3.len(this.v) < 0.08;
      pose = this.perched || (sitting && dist < 0.15) ? { kind: "perch", stiff: 1.05, wave: 0.28 } : { kind: "swim", c: fk < 2 ? 0.6 : this.contract, stiff: 1, wave: 0.7 };
    }
    this.state = state; this.pose = pose;
    // ---- orientation: eyes toward what it wants; the mantle leads when it travels fast (jet swimming is mantle first)
    this.yaw.set(this.yaw.x + wrapAngle(face - this.yaw.x), this.retreat ? 9 : 1.4, 1);
    const f0 = this.facing(), sp = v3.len(this.v);
    let mT = pose.kind === "tuck" ? v3.norm(v3.add(v3.scale(f0, -1), v3.scale(UP, 0.08))) : pose.kind === "perch" ? v3.norm(v3.add(v3.scale(UP, 0.8), v3.scale(f0, -0.62))) : v3.norm(v3.add(UP, v3.scale(f0, -0.48)));
    if (sp > 0.12) mT = v3.norm(v3.add(mT, v3.scale(v3.norm(this.v), (sp - 0.12) * 2.6)));
    this.m = R ? mT : v3.norm(v3.lerp(this.m, mT, 1 - Math.exp(-dt * (this.retreat ? 10 : 1.8))));
    // ---- colour, breath
    this.dark.set(dark); this.pale.set(pale); this.mottle.set(mottle); this.cloud.set(cloud); this.breath.set(R ? 0 : 1); this.live.set(R ? 0 : 1);
    this.sq.set(this.retreat ? 0.78 : 1);
    for (const s of [this.sq, this.yaw, this.dark, this.pale, this.mottle, this.cloud, this.breath, this.live]) { if (R) s.snap(); else s.step(dt); }
    this.cloudPh += dt * this.cloud.x * this.calm;
    // ---- gaze
    this.gazeT = inp.glass ? v3.norm(v3.sub(inp.glass, this.p)) : this.retreat ? [1, -0.2, -0.05] : v3.norm([f0[0], f0[1] - 0.5, -0.12]);
    this.gaze = R ? this.gazeT : v3.norm(v3.lerp(this.gaze, this.gazeT, 1 - Math.exp(-dt * 7)));
    // ---- arms
    const B = this.frameB();
    // Card mode: the arm chain never comes fully to rest (the prototype's roots and tips keep a
    // small limit-cycle jitter), so each frame's arm motion is scaled by calm and freezes at 0.
    // While draping (from construction, for the primed still) the arms run in full with the
    // time base frozen, so they lie down on the sand.
    const armK = this.card && !R ? (this.drape > 0 ? 1 : this.calm) : 1;
    if (this.drape > 0) this.drape -= dt;
    this.armMotion = 0;
    if (armK > 0) {
      const old = armK < 1 ? this.arms.map((a) => a.pts.map((p) => p.slice() as Vec3)) : null;
      for (const arm of this.arms) this.simulate(arm, dt, B, pose, R);
      this.separate();
      if (old) {
        this.armMotion = 0;
        this.arms.forEach((a, k) => {
          const P = a.P!, Q = a.Q!, O = old[k]!;
          for (let i = 1; i < NP; i++) {
            const p = P[i]!, q = Q[i]!, o = O[i];
            if (!o) continue;
            const vel = v3.sub(p, q);
            for (let c = 0; c < 3; c++) { p[c] = o[c]! + (p[c]! - o[c]!) * armK; q[c] = p[c]! - vel[c]! * armK; }
            this.armMotion = Math.max(this.armMotion, Math.abs(p[0] - o[0]), Math.abs(p[1] - o[1]), Math.abs(p[2] - o[2]));
          }
        });
      }
    }
    for (const p of this.parts) if (p.state === "held" && this.fetch && this.fetch.arm) { const T = this.tip(this.fetch.arm); p.pos = [T[0], T[1], Math.max(0.028, T[2] - 0.02)]; p.rot += dt * 0.5; }
    for (const g of this.grains) { g.life += dt; g.v = v3.scale(g.v, Math.exp(-dt * 2.2)); g.v[2] -= 0.55 * dt; g.p = v3.add(g.p, v3.scale(g.v, dt)); if (g.p[2] < 0.004) { g.p[2] = 0.004; g.v = [0, 0, 0]; } }
    this.grains = this.grains.filter((g) => g.life < 3.2 && !R);
    if (t > this.nextBlink && !R && idleOK) { this.blinkT = t; this.nextBlink = t + 3 + rand() * 5; }
    const bk = (t - this.blinkT) / 0.24;
    this.blink = bk >= 0 && bk < 1 ? Math.sin(Math.PI * bk) * 0.95 : this.retreat && this.retreat.phase === "hide" ? 0.35 : 0;
    this.pupil.set(clamp(0.18 + this.dark.x * 0.7 + this.pale.x * 0.4 - (inp.glass ? 0.15 : 0), 0, 1)); if (R) this.pupil.snap(); else this.pupil.step(dt);
    // ---- card mode: calm eases up while engaged (~0.4 s) and down once it is home and alone (~1.2 s)
    if (this.card) {
      const target = inp.engaged || !this.home ? 1 : 0;
      this.calmK = R ? target : target > this.calmK ? Math.min(target, this.calmK + dt / 0.4) : Math.max(target, this.calmK - dt / 1.2);
      this.calm = smooth(this.calmK);
    }
  }
  /** Card mode: on waking, the first blink and the first exploring arm wait as they do after load (3 s, 7 s). */
  wake() {
    this.nextBlink = Math.max(this.nextBlink, this.t + 3);
    this.nextExplore = Math.max(this.nextExplore, this.t + 7);
  }
  /** Card mode: the input has gone. Any touching arm lets go; it swims home (the default goal). */
  rest() {
    if (this.touchArm) { this.touchArm.mode = "rest"; this.touchArm = null; }
  }
  // arms slide past one another instead of passing through: matching points of every pair of arms keep a little apart
  separate() {
    const A = this.arms;
    for (let i = 4; i < NP; i += 1) {
      const r = armR(i / (NP - 1)) * 2.1;
      for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) for (const j of [i, i - 2]) {
        const p = A[a]!.pts[i], q = A[b]!.pts[j]; if (!p || !q) continue;
        const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], L = Math.hypot(dx, dy, dz);
        if (L < r && L > 1e-6) { const c = ((r - L) / L) * 0.5; p[0] += dx * c; p[1] += dy * c; p[2] += dz * c; q[0] -= dx * c; q[1] -= dy * c; q[2] -= dz * c; }
      }
    }
  }
  endExplore() {
    if (this.explore) { this.explore.arm.mode = "rest"; this.explore = null; this.nextExplore = this.t + 3 + this.rand() * 4; }
  }
  // where each segment of an arm would like to point, for the current pose; a travelling ripple runs root to tip
  poseDir(arm: OArm, u: number, B: Body, pose: Pose): Vec3 {
    const rd = this.radial(arm, B), m = B.m, t = this.at;
    let d: Vec3;
    if (pose.kind === "perch") {
      const coil = arm.vc * (1 + 0.45 * Math.sin(t * 0.25 + arm.phase)), rh = rot(v3.norm([rd[0], rd[1], 0]), UP, arm.vs + 0.12 * Math.sin(t * 0.23 + arm.phase * 2)),
        cu = arm.curl0 * coil * (Math.pow(u, 1.7) * 2.6 + sstep(0.75, 1, u) * 1.6), rr = rot(rh, UP, cu);
      d = u < 0.14 ? v3.norm(v3.add(v3.scale(rr, 0.55), [0, 0, -1])) : v3.norm(v3.add(rr, [0, 0, -0.3 + arm.lift0 * 1.6 * sstep(0.72, 1, u)]));
    } else if (pose.kind === "swim") {
      const th = lerp(0.18, 0.95, Math.pow(u, 0.9)), open = v3.norm(v3.add(v3.add(v3.scale(rd, Math.cos(th)), v3.scale(m, -Math.sin(th))), v3.scale(rd, 0.42 * sstep(0.62, 1, u))));
      const closed = v3.norm(v3.add(v3.scale(m, -1), v3.scale(rd, 0.3 * (1 - u) + 0.16 * sstep(0.7, 1, u))));
      d = v3.norm(v3.lerp(open, closed, (pose.c ?? 0) * 0.8));
    } else if (pose.kind === "trail") d = v3.norm(v3.add(pose.back!, v3.scale(rd, 0.1 * (1 - u))));
    else {
      const base = v3.norm(v3.add(v3.add(v3.scale(rd, 0.5), v3.scale(m, -0.9)), [0, 0, -0.5 * sstep(0, 0.35, u)])); // in the den: arms spill out of the mouth onto the sand and coil
      d = rot(base, UP, arm.curl0 * arm.vc * (Math.pow(u, 1.8) * 2.4 + 0.3 * Math.sin(t * 0.3 + arm.phase)));
    }
    const A = pose.wave * 0.5 * u * this.live.x;
    if (A > 1e-3) {
      let pa = v3.cross(d, m); pa = v3.len(pa) < 1e-4 ? v3.cross(d, [1, 0, 0]) : pa; pa = v3.norm(pa);
      const pb = v3.cross(d, pa);
      d = v3.norm(v3.add(d, v3.add(v3.scale(pa, A * Math.sin(t * 0.85 - u * 6 + arm.phase)), v3.scale(pb, A * 0.6 * Math.cos(t * 0.6 - u * 5 + arm.phase * 1.3)))));
    }
    return d;
  }
  // an arm is a free chain in water: each segment is only nudged toward its pose direction (firmly at the root, barely at the tip),
  // so the body's motion, drag and weight shape it; a reaching tip is drawn to its target; sand, body and glass push back
  simulate(arm: OArm, dt: number, B: Body, pose: Pose, R: boolean) {
    const n = NP, seg = arm.L / (n - 1), root = this.root(arm, B);
    if (!arm.P) {
      const P0: Vec3[] = [root.slice() as Vec3];
      for (let i = 1; i < n; i++) P0.push(v3.add(P0[i - 1]!, v3.scale(this.poseDir(arm, i / (n - 1), B, pose), seg)));
      arm.P = P0; arm.Q = P0.map((p) => p.slice() as Vec3);
    }
    const P = arm.P, Q = arm.Q!, sub = R ? 12 : 3, h = R ? 1 / 60 : dt / sub, drag = Math.exp(-h / 0.45), grav = 0.3 * h * h;
    const reach = arm.mode !== "rest" && arm.target, blobs: [Vec3, number][] = [[B.H, 0.095 * OS], [B.nC, 0.08 * OS], [B.mC, 0.115 * OS]];
    const stiff = pose.stiff * (reach ? 0.55 : 1), D: Vec3[] = [], K: number[] = []; // pose directions and pull rates don't change within a frame
    for (let i = 1; i < n; i++) { const u = i / (n - 1); D[i] = this.poseDir(arm, u, B, pose); K[i] = 1 - Math.exp(-h * (5.5 * Math.pow(1 - u, 1.6) + 0.4) * stiff); }
    for (let s = 0; s < sub; s++) {
      P[0] = root.slice() as Vec3; Q[0] = root.slice() as Vec3;
      for (let i = 1; i < n; i++) {
        const p = P[i]!, q = Q[i]!, vx = (p[0] - q[0]) * drag, vy = (p[1] - q[1]) * drag, vz = (p[2] - q[2]) * drag;
        q[0] = p[0]; q[1] = p[1]; q[2] = p[2]; p[0] += vx; p[1] += vy; p[2] += vz - grav;
      }
      for (let i = 1; i < n; i++) {
        const d = D[i]!, k = K[i]!, p = P[i]!, a = P[i - 1]!;
        p[0] += (a[0] + d[0] * seg - p[0]) * k; p[1] += (a[1] + d[1] * seg - p[1]) * k; p[2] += (a[2] + d[2] * seg - p[2]) * k;
      }
      if (reach) {
        const T = arm.target!, back = v3.norm(v3.sub(P[n - 6]!, T));
        for (let j = 0; j < 5; j++) {
          const p = P[n - 1 - j]!, w = 1 - Math.exp(-h * [3.6, 2, 1.2, 0.7, 0.35][j]!), tg = v3.add(T, v3.scale(back, seg * j));
          p[0] += (tg[0] - p[0]) * w; p[1] += (tg[1] - p[1]) * w; p[2] += (tg[2] - p[2]) * w;
        }
      }
      for (let it = 0; it < 3; it++) {
        for (let i = 0; i < n - 1; i++) {
          const a = P[i]!, b = P[i + 1]!, dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6, c = (L - seg) / L;
          if (i === 0) { b[0] -= dx * c; b[1] -= dy * c; b[2] -= dz * c; } else { const hc = c * 0.5; a[0] += dx * hc; a[1] += dy * hc; a[2] += dz * hc; b[0] -= dx * hc; b[1] -= dy * hc; b[2] -= dz * hc; }
        }
        for (let i = 2; i < n; i++) {
          const p = P[i]!, r = armR(i / (n - 1));
          for (const [c, rad] of blobs) {
            const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2], L = Math.hypot(dx, dy, dz), mm = rad + r * 0.8;
            if (L < mm && L > 1e-5) { const s2 = mm / L; p[0] = c[0] + dx * s2; p[1] = c[1] + dy * s2; p[2] = c[2] + dz * s2; }
          }
          if (p[2] < r + 0.004) { p[2] = r + 0.004; if (pose.kind === "perch") { const q = Q[i]!; q[0] = lerp(q[0], p[0], 0.5); q[1] = lerp(q[1], p[1], 0.5); } }
          p[0] = clamp(p[0], -TANK.x + r, TANK.x - r); p[1] = clamp(p[1], TANK.yF + r, TANK.yB - r); p[2] = Math.min(p[2], TANK.water - r);
        }
      }
    }
    if (R) for (let i = 0; i < n; i++) Q[i] = P[i]!.slice() as Vec3;
    for (let i = 1; i < n; i++) { const p = P[i]!, q = Q[i]!; this.armMotion = Math.max(this.armMotion, Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); }
    arm.pts = P;
  }
}
