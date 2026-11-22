/*
  The crab: walks sideways, squares up to the light with its claws raised, always gets away.
  Ported from experiments/creatures/worlds/octopus/index.html (class Crab).
*/
import { Spring, clamp, v3, wrapAngle, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import { JAR, NEAR_ROCKS, ROCKS, UP, frame, ground, jarAt, jarLocal, translate } from "./world";

export type CrabState = "WANDER" | "THREAT" | "FLEE" | "HIDDEN";
/** One part to draw: the renderer's item, before it is given its mesh name. */
export type Part = { mesh: "sphere"; model: Mat4; scale: number[]; tone: number; pattern: number; shape?: number };

export type CrabPose = { p: Vec2; yaw: number; claws: number; sink: number; gait: number };
/** The crab's rest pose in the centre pose: hidden, sunk, claws in, side-on. */
const REST = { yaw: 1.9, claws: 0.08, sink: 0.7 };

export class Crab {
  p: Vec2 = [0.7, 0.05];
  yaw = new Spring(1.9, 4, 1);
  gait = 0;
  state: CrabState = "WANDER";
  goal: Vec2 | null = null;
  until = 0;
  t = 0;
  claws = new Spring(0, 7, 0.8);
  sink = new Spring(0, 3, 1);
  v: Vec2 = [0, 0];
  alarmT = -9;
  /** Stop (06, after founder review): it goes to its hiding place and stays there, claws still. */
  held = false;

  constructor(private rand: () => number) {}

  z() { return ground(this.p[0], this.p[1]) + 0.032 - this.sink.x * 0.05; }

  // the nearest hiding place: the foot of a rock on the side away from the danger
  hideSpot(from: readonly number[], at: readonly number[] = this.p): Vec2 | null {
    let best: Vec2 | null = null, bd = 9;
    for (const k of [0, 1, 4, 10, 11]) {
      const [c, s] = ROCKS[k]!, away = v3.norm([c[0] - from[0]!, c[1] - from[1]!, 0]), p: Vec2 = [c[0] + away[0] * (s[0] + 0.06), c[1] + away[1] * (s[1] + 0.06)];
      const d = Math.hypot(p[0] - at[0]!, p[1] - at[1]!) + (Math.hypot(p[0] - from[0]!, p[1] - from[1]!) < 0.5 ? 2 : 0);
      if (d < bd && p[1] < 1.2) { bd = d; best = p; }
    }
    return best;
  }
  /** Stop: to `spot` (its hiding place) and stay there. */
  hide(spot: Vec2) {
    this.held = true; this.state = "FLEE"; this.goal = [spot[0], spot[1]];
  }
  /** Stop cleared: it comes out again on its own time. */
  release(t: number) {
    if (!this.held) return;
    this.held = false;
    if (this.state === "HIDDEN") this.until = t + 1.5; else { this.state = "WANDER"; this.goal = null; }
  }
  /** The rest pose (the centre pose's crab): hidden at `spot`, sunk, claws in. */
  rest(spot: Vec2) {
    this.held = true; this.state = "HIDDEN"; this.goal = [spot[0], spot[1]]; this.p = [spot[0], spot[1]]; this.v = [0, 0]; this.gait = 0;
    this.yaw.target = this.yaw.x = REST.yaw; this.claws.target = this.claws.x = REST.claws; this.sink.target = this.sink.x = REST.sink;
    this.yaw.v = this.claws.v = this.sink.v = 0;
  }
  /** Eases the pose toward the rest pose at `spot` by k (0..1); 1 is exact. */
  blendRest(spot: Vec2, k: number, from: CrabPose) {
    const ty = REST.yaw + 2 * Math.PI * Math.round((from.yaw - REST.yaw) / (2 * Math.PI)), tg = 2 * Math.PI * Math.round(from.gait / (2 * Math.PI));
    this.p = [from.p[0] + (spot[0] - from.p[0]) * k, from.p[1] + (spot[1] - from.p[1]) * k];
    this.yaw.x = from.yaw + (ty - from.yaw) * k; this.claws.x = from.claws + (REST.claws - from.claws) * k; this.sink.x = from.sink + (REST.sink - from.sink) * k; this.gait = from.gait + (tg - from.gait) * k;
    this.yaw.v = this.claws.v = this.sink.v = 0; this.v = [0, 0];
    if (k >= 1) this.rest(spot);
  }
  pose(): CrabPose { return { p: [this.p[0], this.p[1]], yaw: this.yaw.x, claws: this.claws.x, sink: this.sink.x, gait: this.gait }; }
  flee(from: readonly number[], t: number) {
    if (this.state === "FLEE" || this.state === "HIDDEN") return;
    this.state = "FLEE"; this.goal = this.hideSpot(from); this.alarmT = t;
  }

  update(dt: number, oc: { p: readonly number[] } | null, lamp: readonly number[] | null, R: boolean) {
    const rand = this.rand, t = (this.t += dt);
    // the light: it squares up to it and lifts its claws
    const ld = lamp ? Math.hypot(lamp[0]! - this.p[0], lamp[1]! - this.p[1], (lamp[2]! - this.z()) * 0.6) : 9;
    if (!this.held && (this.state === "WANDER" || this.state === "THREAT")) { if (ld < 0.42) this.state = "THREAT"; else if (this.state === "THREAT") { this.state = "WANDER"; this.goal = null; } }
    let speed = 0, face = this.yaw.x;
    if (this.state === "WANDER") {
      const g0 = this.goal;
      if (!g0 || Math.hypot(g0[0] - this.p[0], g0[1] - this.p[1]) < 0.04) {
        if (!g0 || t > this.until) {
          for (let k = 0; k < 12; k++) {
            const g: Vec2 = [-0.3 + rand() * 2.1, -0.35 + rand() * 0.8];
            if (!NEAR_ROCKS.some(([c, s]) => Math.hypot((g[0] - c[0]) / (s[0] + 0.08), (g[1] - c[1]) / (s[1] + 0.08)) < 1) && jarLocal([g[0], g[1], 0.03]).rl > 0.45) { this.goal = g; break; }
          }
          this.until = t + 1.5 + rand() * 2.5;
        }
      }
      if (this.goal && t > this.until - 1) speed = 0.11;
      this.sink.set(0);
    } else if (this.state === "THREAT" && lamp) {
      face = Math.atan2(lamp[1]! - this.p[1], lamp[0]! - this.p[0]); this.goal = [this.p[0] - Math.cos(face) * 0.2, this.p[1] - Math.sin(face) * 0.2]; speed = 0.05;
    } else if (this.state === "FLEE") {
      speed = 0.78; this.sink.set(0);
      if (!this.goal || Math.hypot(this.goal[0] - this.p[0], this.goal[1] - this.p[1]) < (this.held ? 1e-4 : 0.05)) { this.state = "HIDDEN"; this.until = t + 5 + (this.held ? 0 : rand() * 3); }
    } else if (this.state === "HIDDEN") {
      this.sink.set(0.7);
      if (!this.held && t > this.until && (!oc || Math.hypot(oc.p[0]! - this.p[0], oc.p[1]! - this.p[1]) > 0.7)) { this.state = "WANDER"; this.goal = null; }
    }
    this.claws.set(this.held && this.state === "HIDDEN" ? REST.claws : this.state === "THREAT" ? 1 : this.state === "FLEE" ? 0.5 : 0.08 + 0.08 * Math.sin(t * 1.3));
    // crabs walk sideways: the body turns so its side faces the way it goes
    if (this.goal && speed > 0) {
      const dx = this.goal[0] - this.p[0], dy = this.goal[1] - this.p[1], L = Math.hypot(dx, dy);
      if (L > 1e-3) {
        const mv = Math.atan2(dy, dx);
        if (this.state !== "THREAT") { const a1 = mv + Math.PI / 2, a2 = mv - Math.PI / 2; face = Math.abs(wrapAngle(a1 - this.yaw.x)) < Math.abs(wrapAngle(a2 - this.yaw.x)) ? a1 : a2; }
        const s = Math.min(speed, L / Math.max(dt, 1e-3)); this.v = [(dx / L) * s, (dy / L) * s];
      }
    } else this.v = [this.v[0] * Math.exp(-dt * 8), this.v[1] * Math.exp(-dt * 8)];
    if (R) this.v = [0, 0];
    this.p[0] += this.v[0] * dt; this.p[1] += this.v[1] * dt;
    for (const [c, s] of NEAR_ROCKS) {
      const qx = (this.p[0] - c[0]) / (s[0] + 0.05), qy = (this.p[1] - c[1]) / (s[1] + 0.05), L = Math.hypot(qx, qy);
      if (L < 1 && L > 1e-5 && c[2] + s[2] > 0.05) { this.p[0] = c[0] + (qx / L) * (s[0] + 0.05); this.p[1] = c[1] + (qy / L) * (s[1] + 0.05); }
    }
    {
      const J = jarLocal([this.p[0], this.p[1], 0.03]);
      if (J.s > -0.1 && J.s < JAR.L && J.rl < JAR.R + 0.07) { const k = (JAR.R + 0.07) / Math.max(J.rl, 1e-3), c = jarAt(J.s); this.p[0] = c[0] + J.rv[0] * k; this.p[1] = c[1] + J.rv[1] * k; }
    }
    this.p[0] = clamp(this.p[0], -0.9, 2.0); this.p[1] = clamp(this.p[1], -0.45, 1.1);
    this.yaw.set(this.yaw.x + wrapAngle(face - this.yaw.x), this.state === "FLEE" ? 14 : 4, 1);
    this.gait += dt * Math.hypot(this.v[0], this.v[1]) * 42;
    for (const s of [this.yaw, this.claws, this.sink]) { if (R) s.snap(); else s.step(dt); }
  }

  // the parts to draw: carapace, eyes on stalks, two claws, eight legs of two segments
  items(): Part[] {
    const f: Vec3 = [Math.cos(this.yaw.x), Math.sin(this.yaw.x), 0], sd: Vec3 = [-f[1], f[0], 0], z = this.z(), c: Vec3 = [this.p[0], this.p[1], z], out: Part[] = [], g = this.gait, sk = this.sink.x;
    const gz = ground(c[0], c[1]);
    const at = (a: number, b: number, cc: number): Vec3 => [c[0] + f[0] * a + sd[0] * b, c[1] + f[1] * a + sd[1] * b, c[2] + cc];
    const seg = (a: Vec3, b: Vec3, r: number) => {
      const m = v3.lerp(a, b, 0.5), d = v3.sub(b, a), L = v3.len(d), x = v3.len(v3.cross(d, UP)) < 1e-4 ? f : v3.cross(d, UP);
      out.push({ mesh: "sphere", model: frame(m, x, d), scale: [r, L * 0.56, r], tone: 0.5, pattern: 11 });
    };
    out.push({ mesh: "sphere", model: frame(c, sd, f), scale: [0.068, 0.05, 0.026], tone: 0.55, pattern: 11, shape: 2 });
    for (const s of [-1, 1]) {
      // eyes
      const e0 = at(0.04, s * 0.018, 0.012), e1 = at(0.05, s * 0.022, 0.03 - sk * 0.02);
      seg(e0, e1, 0.004); out.push({ mesh: "sphere", model: translate(e1), scale: [0.007, 0.007, 0.007], tone: 0.3, pattern: 0 });
      // claws: lifted and opened toward the light when it squares up
      const cl = this.claws.x, sh = at(0.045, s * 0.04, 0.0), el = at(0.075 + cl * 0.01, s * (0.06 + cl * 0.015), 0.01 + cl * 0.05), hd = at(0.1 + cl * 0.02, s * (0.035 + cl * 0.01), 0.012 + cl * 0.085);
      seg(sh, el, 0.008); seg(el, hd, 0.01); out.push({ mesh: "sphere", model: frame(hd, sd, v3.sub(hd, el)), scale: [0.017, 0.026, 0.012], tone: 0.55, pattern: 11 });
      const tip = v3.add(hd, v3.scale(v3.norm(v3.sub(hd, el)), 0.028));
      seg(v3.add(hd, [0, 0, 0.006 + cl * 0.008]), v3.add(tip, [0, 0, 0.008 + cl * 0.012]), 0.004);
      for (let k = 0; k < 4; k++) {
        // walking legs: alternating sets, the step travels sideways
        const ph = g + (k % 2 ? Math.PI : 0) + (s > 0 ? Math.PI : 0), a = 0.03 - k * 0.022, hip = at(a, s * 0.042, 0.0), sw = Math.sin(ph) * 0.018, lift = Math.max(0, Math.cos(ph)) * 0.022;
        const foot = v3.add(at(a * 1.5 + 0.004, s * (0.105 - k * 0.006) + sw, 0), [0, 0, -z + gz + 0.002 + lift + sk * 0.04]), knee = v3.add(v3.lerp(hip, foot, 0.45), [0, 0, 0.03]);
        seg(hip, knee, 0.0055); seg(knee, foot, 0.004);
      }
    }
    return out;
  }
}
