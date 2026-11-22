/*
  The butterfly's simulation, ported from experiments/creatures/butterfly/index.html (class
  Butterfly). Only change: per-frame blends are per-second (follow60, equal at 60 Hz), and the
  random stream is the instance's own.
*/
import { DEG, M4, Spring, clamp, follow60, lerp, v3, wrapAngle, type Mat4, type Vec3, type Vec4 } from "../engine/math";
import { BODY, FORE, HIND, HINGE, WING, densify, inPoly, type WingKind } from "./anatomy";

export const REST_Z = 0.07;
const POLY = { fore: densify(FORE), hind: densify(HIND) };

export type Bounds = { x: number; y: number; z: number };
export type Threat = "flee" | "startle";
export type SimInput = { sunPresent: boolean; sunPlate: Vec3 | null; cursorDist: number; speed: number; threat: Threat | null };
type Flight = { wps: Vec3[]; i: number; t0: number; kind: "flee" | "visit" };

export class Butterfly {
  bounds: Bounds;
  rand: () => number;
  pos: Vec3 = [0, 0, REST_Z];
  vel: Vec3 = [0, 0, 0];
  perch: Vec3 = [0, 0, REST_Z];
  thF = new Spring(84 * DEG, 6, 0.9);
  thH = new Spring(78 * DEG, 4, 0.85);
  twF = 0; twH = 0; bendF = 0; bendH = 0;
  yaw = new Spring(0, 2.5, 1); pitch = new Spring(0, 5, 1); roll = new Spring(0, 4, 1);
  ant = new Spring(0, 9, 0.7); sun = new Spring(0, 3.5, 1);
  temp = 22; flash = 0; sweepF = 0; env = 1; t = 0; mode: "perched" | "flight" = "perched"; state = "RESTING";
  nextPeek: number; peekUntil = 0; alertUntil = 0; alertCD = 0;
  display: { t0: number } | null = null; lastDisplayEnd = -9; settleUntil = 0; stillSince = 0; visitCD = 8;
  phase = 0; freq = 0; prevF: number; prevH: number;
  cooling = false;
  flight: Flight | null = null;
  rhythm = { gliding: false, until: 0 };

  /** `peeks` false (card mode): no first peek at 1.2 s. */
  constructor(bounds: Bounds, rand: () => number, peeks: boolean) {
    this.bounds = bounds;
    this.rand = rand;
    this.nextPeek = peeks ? 1.2 : Infinity;
    this.prevF = this.thF.x; this.prevH = this.thH.x;
  }
  get flying() { return this.mode !== "perched"; }

  /** Is the world point behind a wing (or inside the body) as seen from the camera? Both points in body space. */
  occluded(camL: readonly number[], pL: readonly number[], withBody = true) {
    const d = v3.sub(pL, camL);
    for (const kind of ["fore", "hind"] as const) {
      const th0 = kind === "fore" ? this.thF.x : this.thH.x, bend = kind === "fore" ? this.bendF : this.bendH, W = WING[kind];
      for (const side of [-1, 1]) {
        let th = th0;
        for (let it = 0; it < 2; it++) {
          const c = Math.cos(th), s = Math.sin(th), n = [-s, 0, side * c], den = v3.dot(n, d); if (Math.abs(den) < 1e-6) break;
          const tt = v3.dot(n, v3.sub([side * HINGE, 0, 0.025], camL)) / den; if (tt <= 0.001 || tt >= 0.985) break;
          const hp = v3.add(camL, v3.scale(d, tt)), u = (hp[0] - side * HINGE) * side * c + (hp[2] - 0.025) * s, v = -hp[1];
          if (it === 0) { th = th0 + bend * u * u; continue; }
          const sw = kind === "fore" ? this.sweepF : 0, uu = u * Math.cos(sw) + v * Math.sin(sw), vv = -u * Math.sin(sw) + v * Math.cos(sw);
          if (uu >= 0 && uu <= W.umax && inPoly(POLY[kind], uu, vv)) return true;
        }
      }
    }
    if (withBody)
      for (const [sc, off] of BODY) {
        const oo = [(camL[0]! - off[0]) / sc[0], (camL[1]! - off[1]) / sc[1], (camL[2]! - off[2]) / sc[2]], dd = [d[0] / sc[0], d[1] / sc[1], d[2] / sc[2]];
        const a = v3.dot(dd, dd), bq = 2 * v3.dot(oo, dd), cq = v3.dot(oo, oo) - 1, disc = bq * bq - 4 * a * cq; if (disc < 0) continue;
        const t1 = (-bq - Math.sqrt(disc)) / (2 * a); if (t1 > 0.001 && t1 < 0.985) return true;
      }
    return false;
  }

  warn() {
    if (this.flying) return;
    if (this.display || this.t - this.lastDisplayEnd < 2.5) { this.takeoff("flee"); return; }
    this.display = { t0: this.t }; this.flash = 1; this.ant.v += 8;
  }
  startle() { if (this.flying || this.t < this.alertCD || this.display) return; this.alertUntil = this.t + 0.45; this.alertCD = this.t + 1.6; this.ant.v += 6; }

  takeoff(kind: "flee" | "visit", cursor?: Vec3 | null) {
    if (this.flying) return;
    const b = this.bounds, P = this.perch, rand = this.rand;
    let away = cursor ? v3.norm([P[0] - cursor[0], P[1] - cursor[1], 0]) : v3.norm([rand() - 0.5, rand() - 0.5, 0]);
    if (!isFinite(away[0])) away = [1, 0, 0];
    const rot = (d: readonly number[], a: number): Vec3 => [d[0]! * Math.cos(a) - d[1]! * Math.sin(a), d[0]! * Math.sin(a) + d[1]! * Math.cos(a), 0];
    const at = (x: number, y: number, z: number): Vec3 => [clamp(x, -b.x, b.x), clamp(y, -b.y, b.y), clamp(z, 0.15, b.z)];
    let wps: Vec3[];
    if (kind === "visit" && cursor) {
      const toP = v3.norm([P[0] - cursor[0], P[1] - cursor[1], 0]), side = rot(toP, Math.PI / 2);
      wps = [at(cursor[0] + toP[0] * 0.35, cursor[1] + toP[1] * 0.35, b.z * 0.8), at(cursor[0] + side[0] * 0.4, cursor[1] + side[1] * 0.4, b.z * 0.6), at(P[0] - side[0] * 0.3, P[1] - side[1] * 0.3, 0.32)];
    } else {
      const r1 = rot(away, 1.9), c: readonly number[] = cursor || [P[0] + rot(away, 3.4)[0] * 0.8, P[1] + rot(away, 3.4)[1] * 0.8];
      const toP = v3.norm([P[0] - c[0]!, P[1] - c[1]!, 0]);
      wps = [at(P[0] + away[0] * 0.9, P[1] + away[1] * 0.9, b.z * 0.75), at(P[0] + r1[0] * 1.1, P[1] + r1[1] * 1.1, b.z), at(c[0]! + toP[0] * 0.45, c[1]! + toP[1] * 0.45, b.z * 0.8), at(P[0] - away[0] * 0.35, P[1] - away[1] * 0.35, 0.34)];
    }
    this.flight = { wps, i: 0, t0: this.t, kind };
    this.mode = "flight"; this.display = null; this.phase = Math.PI / 2; this.freq = 7.5; this.stillSince = 0;
    this.vel = [0, 0, 0.45]; this.env = 1; this.rhythm = { gliding: false, until: this.t + 1.6 };
  }

  update(dt: number, inp: SimInput, reduced: boolean) {
    this.t += dt;
    this.sun.set(inp.sunPresent ? 1 : 0, 3.2, 1); this.sun.step(dt);
    const sun = clamp(this.sun.x, 0, 1);
    const open = Math.max(0, Math.cos(this.thF.x));
    this.temp += dt * (6 * sun * open + (this.flying ? 2 : 0) - 0.35 * (this.temp - 22));
    if (this.temp > 35.5) this.cooling = true; if (this.temp < 33.5) this.cooling = false;
    this.flash = Math.max(0, this.flash - dt / 2.2);

    if (reduced) {
      this.mode = "perched"; this.pos = [...this.perch]; this.vel = [0, 0, 0];
      this.thF.x = sun > 0.25 ? 16 * DEG : 82 * DEG; this.thH.x = this.thF.x - 4 * DEG; this.thF.v = this.thH.v = 0; this.yaw.x = this.pitch.x = this.roll.x = 0; this.ant.x = 0;
      this.sun.x = this.sun.target; this.sun.v = 0;
      this.twF = this.twH = this.bendF = this.bendH = 0; this.state = this.flash > 0 ? "DISPLAY" : sun > 0.25 ? "BASKING" : "RESTING"; return;
    }
    if (this.flying) this.updateFlight(dt); else this.updatePerched(dt, inp, sun);

    // bend: tips lag the root, proportional to angular speed (prototype: lerp 0.6 per frame)
    const dF = (this.thF.x - this.prevF) / Math.max(dt, 1e-3), dH = (this.thH.x - this.prevH) / Math.max(dt, 1e-3);
    const kb = follow60(0.6, dt);
    this.bendF = lerp(this.bendF, clamp(-0.009 * dF, -0.5, 0.5), kb); this.bendH = lerp(this.bendH, clamp(-0.011 * dH, -0.55, 0.55), kb);
    this.prevF = this.thF.x; this.prevH = this.thH.x;
    this.yaw.step(dt); this.pitch.step(dt); this.roll.step(dt); this.ant.step(dt);
    this.sweepF = 24 * DEG * clamp((this.thF.x - 45 * DEG) / (40 * DEG), 0, 1) * (this.flying ? 0.35 : 1);
  }

  updatePerched(dt: number, inp: SimInput, sun: number) {
    const t = this.t; let thT = 84 * DEG, w = 5, z = 0.9, state = "RESTING";
    const d = inp.cursorDist ?? 9, spd = inp.speed ?? 0;
    // threat assessment, in units of the half-span
    if (inp.threat === "flee" && t > this.settleUntil) { this.takeoff("flee", inp.sunPlate); return; }
    if (inp.threat) this.startle();
    const wary = inp.sunPresent && d < 0.6 && spd < 650;
    if (inp.sunPresent && spd < 40) { if (!this.stillSince) this.stillSince = t; } else this.stillSince = 0;
    if (inp.sunPresent && this.stillSince && t - this.stillSince > 4.5 && d > 0.9 && t > this.visitCD) { this.visitCD = t + 14; this.takeoff("visit", inp.sunPlate); return; }

    if (sun > 0.25) {
      const breath = Math.sin((t * 2 * Math.PI) / 3.4) * 0.5 + 0.5;
      if (this.cooling) { thT = (46 - 5 * breath) * DEG; state = "COOLING"; w = 3.5; }
      else { thT = (3 + 7 * breath) * DEG; state = this.temp < 31 ? "WARMING" : "BASKING"; w = this.temp < 31 ? 3 : 4.2; }
    } else { if (t > this.nextPeek) { this.peekUntil = t + 0.9; this.nextPeek = Infinity; } if (t < this.peekUntil) { thT = 46 * DEG; w = 4; } }
    if (wary) { thT = 58 * DEG; state = "WARY"; w = 3.2; }
    if (t < this.settleUntil) { state = "SETTLING"; }
    if (t < this.alertUntil) { thT = 86 * DEG; w = 11; z = 1; state = "ALERT"; }
    let flick: number | null = null;
    if (this.display) {
      const k = Math.min(4, Math.floor((t - this.display.t0) / 0.42)); flick = [4, 40, 4, 4, 4][k]! * DEG; state = "DISPLAY";
      if (t - this.display.t0 > 2.2) { this.display = null; this.lastDisplayEnd = t; }
    }
    const tF = flick ?? thT, tH = flick != null ? flick + 4 * DEG : thT - (thT > 60 * DEG ? 7 : 3) * DEG;
    this.thF.set(tF, flick != null ? 13 : w, flick != null ? 0.75 : z);
    this.thH.set(tH, flick != null ? 10 : w * 0.66, flick != null ? 0.8 : z); // hindwings lag
    this.thF.step(dt); this.thH.step(dt);
    // prototype: lerp 0.1 per frame
    const kt = follow60(0.1, dt);
    this.twF = lerp(this.twF, 0, kt); this.twH = lerp(this.twH, 0, kt);
    // posture: back to the sun, and a lateral-basking roll when the wings are closed
    let yawT = 0, rollT = 0;
    if (inp.sunPlate && sun > 0.25) {
      const dx = inp.sunPlate[0] - this.pos[0], dy = inp.sunPlate[1] - this.pos[1];
      yawT = clamp(wrapAngle(Math.atan2(dx, -dy)), -40 * DEG, 40 * DEG);
      if (this.thF.x > 50 * DEG) rollT = clamp(-dx * 0.25, -0.25, 0.25);
    }
    this.yaw.set(this.yaw.x + wrapAngle(yawT - this.yaw.x), 2.3, 1); this.pitch.set(0, 5, 1); this.roll.set(rollT, 3, 1);
    this.ant.set(wary || state === "ALERT" || state === "DISPLAY" ? 0.4 : 0, 9, 0.7);
    this.pos = [...this.perch]; this.vel = [0, 0, 0];
    this.state = state;
  }

  updateFlight(dt: number) {
    const t = this.t, f = this.flight!, b = this.bounds, rand = this.rand;
    const landing = f.i >= f.wps.length || t - f.t0 > 12;
    const target = landing ? this.perch : f.wps[f.i]!;
    const dx = v3.sub(target, this.pos), dist = v3.len(dx);
    // a calm rhythm: a few slow beats, then a glide on still wings
    if (!landing && t > this.rhythm.until) { const g = !this.rhythm.gliding; this.rhythm = { gliding: g, until: t + (g ? 0.7 + rand() * 0.8 : (2 + Math.floor(rand() * 3)) / 2.2) }; }
    const glide = this.rhythm.gliding && !landing;
    this.env = lerp(this.env, glide ? 0.1 : 1, 1 - Math.exp(-dt * 3));
    const speed = landing ? clamp(dist * 1.3, 0.14, 0.62) : 0.62;
    const des = v3.scale(v3.norm(dx), speed); des[2] += landing ? 0 : glide ? -0.1 : 0.08;
    const k = Math.min(1, dt * (landing ? 2.2 : 1.4));
    this.vel = v3.add(this.vel, v3.scale(v3.sub(des, this.vel), k));
    // a slow, wandering drift
    const j = landing ? Math.min(1, dist * 2) : 1;
    this.vel[0] += (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 2.1 + 1)) * 0.35 * dt * j;
    this.vel[1] += (Math.cos(t * 1.1) + 0.4 * Math.sin(t * 1.9 + 2)) * 0.35 * dt * j;
    this.pos = v3.add(this.pos, v3.scale(this.vel, dt));
    if (landing && dist < 0.45) {
      const a = 1 - Math.exp(-dt * 2.2), np = v3.add(this.pos, v3.scale(v3.sub(this.perch, this.pos), a));
      this.vel = v3.scale(v3.sub(np, this.pos), 1 / Math.max(dt, 1e-3)); this.pos = np;
    }
    this.pos[0] = clamp(this.pos[0], -b.x * 1.1, b.x * 1.1); this.pos[1] = clamp(this.pos[1], -b.y * 1.1, b.y * 1.1); this.pos[2] = clamp(this.pos[2], REST_Z, b.z * 1.1);
    if (!landing && dist < 0.2) f.i++;
    // flapping: slow, deep beats; the hindwing lags the forewing by ~30°, wings twist at stroke reversal
    const near = landing ? clamp(dist / 0.4, 0, 1) : 1;
    this.freq = lerp(this.freq, landing ? lerp(1.5, 2.2, near) : glide ? 1.4 : 2.2, 1 - Math.exp(-dt * 2));
    this.phase += 2 * Math.PI * this.freq * dt;
    const e = this.env, amp = lerp(30, 50, near) * e * DEG, mid = lerp(12, 26, e) * DEG;
    this.thF.x = mid + amp * Math.sin(this.phase); this.thH.x = mid - 2 * DEG + amp * 0.9 * Math.sin(this.phase - 0.55);
    this.thF.v = this.thH.v = 0; this.thF.target = this.thF.x; this.thH.target = this.thH.x;
    this.twF = 0.26 * e * Math.cos(this.phase); this.twH = 0.2 * e * Math.cos(this.phase - 0.55);
    const sp = Math.hypot(this.vel[0], this.vel[1]);
    if (sp > 0.05) {
      const yt = Math.atan2(-this.vel[0], this.vel[1]); const prev = this.yaw.target;
      this.yaw.set(this.yaw.x + wrapAngle(yt - this.yaw.x), 2.6, 1);
      this.roll.set(clamp((-wrapAngle(this.yaw.target - prev) / Math.max(dt, 1e-3)) * 0.12, -0.35, 0.35), 2.5, 1);
    }
    this.pitch.set(clamp(0.12 + this.vel[2] * 0.4, -0.15, 0.4), 2.5, 1);
    this.ant.set(0.15, 9, 0.7);
    this.state = landing ? "LANDING" : f.kind === "visit" ? "INVESTIGATING" : "FLIGHT";
    if (landing && dist < 0.03) { // touchdown: wings snap shut, then settle
      this.mode = "perched"; this.pos = [...this.perch]; this.vel = [0, 0, 0]; this.flight = null;
      this.thF.set(84 * DEG, 3.2, 0.9); this.thH.set(78 * DEG, 2.4, 0.9); this.settleUntil = t + 1.6; this.state = "SETTLING"; this.visitCD = Math.max(this.visitCD, t + 10);
    }
  }

  /** The body's world matrix, including the flap bob. */
  bodyMatrix(): Mat4 {
    const bob = this.flying ? 0.035 * this.env * Math.sin(this.phase + Math.PI / 2) : 0;
    return M4.mul(M4.T(this.pos[0], this.pos[1], this.pos[2] + bob), M4.mul(M4.rz(this.yaw.x), M4.mul(M4.rx(this.pitch.x), M4.ry(this.roll.x))));
  }
  /** JS mirror of the wing vertex shader, for annotations. */
  wingPoint(kind: WingKind, u0: number, v0: number, side: number, B: Mat4): Vec4 {
    const sw = kind === "fore" ? this.sweepF : 0, u = u0 * Math.cos(sw) - v0 * Math.sin(sw), v = u0 * Math.sin(sw) + v0 * Math.cos(sw);
    const th = (kind === "fore" ? this.thF.x : this.thH.x) + (kind === "fore" ? this.bendF : this.bendH) * u * u;
    const tw = kind === "fore" ? this.twF : this.twH, vc = WING[kind].vc;
    const p = [side * (HINGE + u * Math.cos(th)), -v, 0.025 + u * Math.sin(th) + tw * (v - vc) * u];
    return M4.apply(B, p);
  }
}
