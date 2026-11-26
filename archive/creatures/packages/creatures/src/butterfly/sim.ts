/*
  The butterfly, ported from experiments/creatures/worlds/butterfly/index.html (class Butterfly).
  Behaviour, constants and timings are the prototype's. Changes for the engine:
  - its random stream is the specimen's own (prng(53)), never a shared one;
  - per-frame blends are per-second (follow60), so it moves the same at 30, 60 or 120 Hz;
  - card hooks: a ceiling for flight targets and rest spots (its wings stay clear of the card's
    text), the governor's word to move off the text, touch settling, and no perch cuts under
    reduced motion.
*/
import { DEG, M4, Spring, clamp, follow60, lerp, v3, wrapAngle, type Mat4, type Vec3, type Vec4 } from "../engine/math";
import { BODY, HINGE, WING, densify, FORE, HIND, inPoly, type WingKind } from "./anatomy";
import { BS, FLY, LIFT, d2, type Flower, type Perch, type Rand, type World } from "./world";

export type Threat = "flee" | "startle";

export type SimInput = {
  sunPresent: boolean;
  sunPlate: Vec3 | null;
  finger: Vec3 | null;
  fingerStill: number;
  pointFlower: Flower | null;
  pointHeld: number;
  cursorDist: number;
  speed: number;
  threat: Threat | null;
  shaft: number;
  /** Card: touch sleep. Hold the next perch. */
  settling: boolean;
  /** Card: Stop motion. It flies home to the centre flower and rests there, wings folded side-on. */
  stop: boolean;
  /** Card: the governor wants the creature off the text now. */
  mustLeave: boolean;
  /** Card: brings a flight target where its whole body can be framed, wings below the card's text. */
  lower: (p: Vec3) => Vec3;
};

type Act = { kind: "feed" | "finger" | "bask" | "rest"; until: number };
type Flight = { wps: Vec3[]; i: number; t0: number; kind: string; followed: number };
type Rhythm = { gliding: boolean; until: number };

const POLY = { fore: densify(FORE), hind: densify(HIND) };

export class Butterfly {
  perch: Perch;
  pos: Vec3;
  vel: Vec3 = [0, 0, 0];
  thF = new Spring(84 * DEG, 6, 0.9);
  thH = new Spring(78 * DEG, 4, 0.85);
  twF = 0;
  twH = 0;
  bendF = 0;
  bendH = 0;
  yaw = new Spring(Math.PI / 2, 2.5, 1);
  pitch = new Spring(0, 5, 1);
  roll = new Spring(0, 4, 1);
  ant = new Spring(0, 9, 0.7);
  sun = new Spring(0, 3.5, 1);
  tongue = new Spring(0, 3, 1);
  temp = 26;
  cooling = false;
  flash = 0;
  sweepF = 0;
  env = 1;
  t = 0;
  mode: "perched" | "flight" = "perched";
  state = "FEEDING";
  alertUntil = 0;
  alertCD = 0;
  display: { t0: number } | null = null;
  lastDisplayEnd = -9;
  settleUntil = 0;
  phase = 0;
  freq = 0;
  prevF: number;
  prevH: number;
  visits = 0;
  fingerCD = 0;
  act: Act | null = null;
  perchYaw = Math.PI / 2;
  flight: Flight | null = null;
  rhythm: Rhythm = { gliding: false, until: 0 };
  /** Card: whether a perch keeps its wings clear of the card's text (set by the specimen each step). */
  fits: (p: Vec3) => boolean = () => true;
  /** Card: how much room (px) a rest spot leaves under the card's text; the most-room spots are the fallback. */
  room: (p: Vec3) => number = () => Infinity;
  /** Card: whether a point is inside its territory (see the specimen). */
  inTerritory: (p: Vec3) => boolean = () => true;
  /** Card: the flower at the centre of the card, where a stop sends it (null on the stage). */
  centre: Flower | null = null;
  /** Card: a stop is in progress (set from the input each step). */
  private stopping = false;
  /** The flap's current mid angle and amplitude (radians): the footprint covers both stroke ends. */
  flapMid = 0;
  flapAmp = 0;
  /** Card: the lowest the wings may beat (radians), so the downstroke never leaves the card's foot. */
  thMin = -Math.PI / 2;
  /** Card: 0–1, how close its lowest part is to the card's foot (set by the specimen): flattens the downstroke and the climb. */
  low = 0;
  /** Card: 0–1, how close its highest part is to the subdomain row (set by the specimen): flattens the upstroke. */
  high = 0;
  /** Card: 0–1, sink away from the card's text in flight (set by the specimen). */
  sink = 0;
  /** At home: perched on the centre flower in the rest pose. */
  get home() {
    return !this.flying && !!this.centre && this.perch.ref === this.centre;
  }

  constructor(
    private world: World,
    private rand: Rand,
  ) {
    const P = world.perches();
    this.perch = P[2]!;
    this.pos = [...this.perch.pos];
    this.prevF = this.thF.x;
    this.prevH = this.thH.x;
    this.begin(true);
    this.yaw.x = this.yaw.target = this.perchYaw;
  }

  get flying() {
    return this.mode !== "perched";
  }

  /** Is the world point behind a wing (or inside the body) as seen from the camera? Both points in body space. */
  occluded(camL: Vec3, pL: Vec3, withBody = true) {
    const d = v3.sub(pL, camL);
    for (const kind of ["fore", "hind"] as const) {
      const th0 = kind === "fore" ? this.thF.x : this.thH.x, bend = kind === "fore" ? this.bendF : this.bendH, W = WING[kind];
      for (const side of [-1, 1]) {
        let th = th0;
        for (let it = 0; it < 2; it++) {
          const c = Math.cos(th), s = Math.sin(th), n = [-s, 0, side * c], den = v3.dot(n, d);
          if (Math.abs(den) < 1e-6) break;
          const tt = v3.dot(n, v3.sub([side * HINGE, 0, 0.025], camL)) / den;
          if (tt <= 0.001 || tt >= 0.985) break;
          const hp = v3.add(camL, v3.scale(d, tt)), u = (hp[0] - side * HINGE) * side * c + (hp[2] - 0.025) * s, v = -hp[1];
          if (it === 0) { th = th0 + bend * u * u; continue; }
          const sw = kind === "fore" ? this.sweepF : 0, uu = u * Math.cos(sw) + v * Math.sin(sw), vv = -u * Math.sin(sw) + v * Math.cos(sw);
          if (uu >= 0 && uu <= W.umax && inPoly(POLY[kind], uu, vv)) return true;
        }
      }
    }
    if (withBody)
      for (const [sc, off] of BODY) {
        const oo = [(camL[0] - off[0]) / sc[0], (camL[1] - off[1]) / sc[1], (camL[2] - off[2]) / sc[2]], dd = [d[0] / sc[0], d[1] / sc[1], d[2] / sc[2]];
        const a = v3.dot(dd, dd), bq = 2 * v3.dot(oo, dd), cq = v3.dot(oo, oo) - 1, disc = bq * bq - 4 * a * cq;
        if (disc < 0) continue;
        const t1 = (-bq - Math.sqrt(disc)) / (2 * a);
        if (t1 > 0.001 && t1 < 0.985) return true;
      }
    return false;
  }

  /** What it does once it has landed, and for how long: never long. */
  begin(first = false) {
    const p = this.perch, t = this.t, rand = this.rand;
    if (this.stopping && p.ref && p.ref === this.centre) {
      // home: rests there, wings folded, side-on to you, until the stop is lifted
      this.act = { kind: "rest", until: Infinity };
      const cur = this.yaw.x;
      this.perchYaw = Math.abs(wrapAngle(Math.PI / 2 - cur)) < Math.abs(wrapAngle(-Math.PI / 2 - cur)) ? Math.PI / 2 : -Math.PI / 2;
      p.ref.dip.v -= 1.2;
      return;
    }
    if (p.kind === "flower") { this.act = { kind: "feed", until: t + 3.5 + rand() * 2.5 }; if (p.ref) p.ref.dip.v -= 1.2; }
    else if (p.kind === "finger") this.act = { kind: "finger", until: t + 9 };
    else if (p.kind === "leaf") this.act = { kind: "bask", until: t + 3 + rand() * 2 };
    else this.act = { kind: "rest", until: t + 2 + rand() * 1.5 };
    // side-on to you when it settles with its wings folded; turned a little toward the light to bask
    // (whichever side is nearer the way it is already facing, so it settles without spinning round)
    const cur = first ? Math.PI / 2 : this.yaw.x;
    const pick = (opts: number[]) => opts.reduce((a, b) => (Math.abs(wrapAngle(a - cur)) < Math.abs(wrapAngle(b - cur)) ? a : b));
    if (p.kind === "leaf") this.perchYaw = pick([-1, 1].map((s) => s * (0.35 + rand() * 0.4)));
    else { const side = pick([Math.PI / 2, -Math.PI / 2]); this.perchYaw = side + (rand() - 0.5) * 0.5; }
  }

  warn() {
    if (this.flying) return;
    if (this.display || this.t - this.lastDisplayEnd < 2.5) { this.flee(); return; }
    this.display = { t0: this.t };
    this.flash = 1;
    this.ant.v += 8;
  }
  startle() {
    if (this.flying || this.t < this.alertCD || this.display) return;
    this.alertUntil = this.t + 0.45;
    this.alertCD = this.t + 1.6;
    this.ant.v += 6;
  }

  /** Rest spots it may take: those that fit; if none does, the two that leave the most room under the text. */
  private clearOf(all: Perch[]): Perch[] {
    const clear = all.filter((p) => this.fits(p.pos));
    if (clear.length) return clear;
    const near = all.filter((p) => this.inTerritory(p.pos));
    return (near.length ? near : all).sort((a, b) => this.room(b.pos) - this.room(a.pos)).slice(0, 2);
  }
  /** Somewhere to go next: flowers with nectar, the one you point at, never the same place twice in a row. */
  choose(pointed: Flower | null): Perch {
    const cur = this.perch;
    const all = this.world.perches().filter((p) => !(p.kind === cur.kind && (p.ref ? p.ref === cur.ref : p.key === cur.key)));
    // card: rest spots where it would cover the card's text are passed over (if any other is free)
    const P = this.clearOf(all);
    if (pointed) { const m = all.find((p) => p.ref === pointed); if (m) return m; }
    const fresh = P.find((p) => p.ref?.fresh);
    if (fresh?.ref) { fresh.ref.fresh = false; return fresh; }
    const w = P.map((p) => (p.kind === "flower" ? 0.25 + (p.ref?.nectar ?? 0) * 1.6 : p.kind === "leaf" ? 0.7 : 0.25));
    let s = w.reduce((a, b) => a + b, 0) * this.rand();
    let pick = P[0]!;
    for (let i = 0; i < P.length; i++) { s -= w[i]!; if (s <= 0) { pick = P[i]!; break; } }
    return pick;
  }

  /** Fly to a perch on a lazy arc: lift off, drift over in the open, come in from above. */
  flyTo(perch: Perch, kind = "travel", extra = 0, inp?: SimInput) {
    const rand = this.rand, P0 = this.pos, P1 = perch.pos, b = FLY;
    const lower = inp?.lower ?? ((p: Vec3) => p);
    const at = (p: Vec3): Vec3 => lower([clamp(p[0], -b.x, b.x), clamp(p[1], -b.y, b.y), clamp(p[2], 0.25, b.z)]);
    const mid = v3.lerp(P0, P1, 0.5), side = v3.norm([-(P1[1] - P0[1]) || 1, P1[0] - P0[0], 0]), wig = (rand() - 0.5) * 1.2;
    const lift = v3.add(P0, [(rand() - 0.5) * 0.4, -0.25, 0.5]);
    const over = v3.add(mid, [side[0] * wig, side[1] * wig - 0.2, Math.max(P0[2], P1[2]) - mid[2] + 0.35 + extra * 0.5]);
    // home on a stop: straight there, no wandering arc
    // home: one leg to beside the centre flower, then in along x, so it arrives side-on (no turn after touchdown)
    const from = P0[0] >= P1[0] ? 1 : -1;
    const wps: Vec3[] = kind === "home" ? (Math.abs(P0[0] - P1[0]) > 1.3 ? [v3.add(P1, [from * 0.55, -0.05, 0.08])] : []) : [at(lift), at(over)];
    for (let i = 0; i < extra * 2; i++) { const x = (rand() - 0.5) * 4.6, y = (rand() - 0.5) * 1.6, z = 0.9 + rand() * 0.6; wps.push(at([x, y, z])); }
    wps.push(at(v3.add(P1, [0, -0.25, 0.45])));
    if (this.flying && kind !== "home") wps.shift();
    this.flight = { wps, i: 0, t0: this.t, kind, followed: 0 };
    this.perch = perch;
    if (!this.flying) { this.phase = Math.PI / 2; this.freq = 2.4; this.vel = [0, 0, kind === "home" ? 0.2 : 0.45]; this.env = 1; this.rhythm = { gliding: false, until: this.t + 1.6 }; }
    this.mode = "flight";
    this.display = null;
    this.act = null;
  }
  flee(inp?: SimInput) {
    const P = this.clearOf(this.world.perches());
    const far = P.slice().sort((a, b) => d2(b.pos, this.pos) - d2(a.pos, this.pos))[0]!;
    this.flyTo(far, "flee", 0.6, inp);
    this.ant.v += 6;
  }

  update(dt: number, inp: SimInput, reduced: boolean, cuts = true) {
    const t = (this.t += dt);
    this.stopping = inp.stop && !!this.centre;
    // played again after a stop: it rests a moment longer at home, then roams
    if (!this.stopping && this.act?.until === Infinity) this.act.until = t + 1.5;
    this.sun.set(inp.sunPresent ? 1 : 0, 3.2, 1);
    this.sun.step(dt);
    const sun = clamp(Math.max(this.sun.x, inp.shaft), 0, 1);
    const open = Math.max(0, Math.cos(this.thF.x));
    this.temp += dt * (6 * sun * open + (this.flying ? 2 : 0) - 0.35 * (this.temp - 24));
    if (this.temp > 35.5) this.cooling = true;
    if (this.temp < 33.5) this.cooling = false;
    this.flash = Math.max(0, this.flash - dt / 2.2);
    if (!this.flying && this.perch.kind !== "finger") this.world.refresh(this.perch);
    if (reduced) {
      // no flight: it changes perch every few seconds without moving between them (stage only)
      if (cuts && (!this.act || t > this.act.until + 4)) { this.perch = this.choose(inp.pointFlower); this.begin(); }
      this.mode = "perched";
      this.flight = null;
      this.pos = [...this.perch.pos];
      this.vel = [0, 0, 0];
      const feed = this.act?.kind === "feed";
      this.thF.x = sun > 0.25 && !feed ? 16 * DEG : 82 * DEG;
      this.thH.x = this.thF.x - 4 * DEG;
      this.thF.v = this.thH.v = 0;
      this.yaw.x = this.perchYaw;
      this.pitch.x = this.roll.x = 0;
      this.ant.x = 0;
      this.tongue.x = feed ? 1 : 0;
      this.sun.x = this.sun.target;
      this.sun.v = 0;
      this.twF = this.twH = this.bendF = this.bendH = 0;
      this.sweepF = 0;
      this.state = feed ? "FEEDING" : sun > 0.25 ? "BASKING" : "RESTING";
      return;
    }
    if (this.flying) this.updateFlight(dt, inp);
    else this.updatePerched(dt, inp, sun);
    const dF = (this.thF.x - this.prevF) / Math.max(dt, 1e-3), dH = (this.thH.x - this.prevH) / Math.max(dt, 1e-3);
    // prototype: lerp 0.6 per frame
    const kb = follow60(0.6, dt);
    this.bendF = lerp(this.bendF, clamp(-0.009 * dF, -0.5, 0.5), kb);
    this.bendH = lerp(this.bendH, clamp(-0.011 * dH, -0.55, 0.55), kb);
    this.prevF = this.thF.x;
    this.prevH = this.thH.x;
    this.yaw.step(dt); this.pitch.step(dt); this.roll.step(dt); this.ant.step(dt); this.tongue.step(dt);
    this.sweepF = 24 * DEG * clamp((this.thF.x - 45 * DEG) / (40 * DEG), 0, 1) * (this.flying ? 0.35 : 1);
  }

  private updatePerched(dt: number, inp: SimInput, sun: number) {
    const t = this.t;
    let thT = 84 * DEG, w = 5, z = 0.9, state = "RESTING", tongueT = 0;
    if (this.stopping && this.centre && this.perch.ref !== this.centre) { this.goHome(inp); return; }
    // already on the centre flower (feeding, basking): it settles there into the rest pose
    if (this.stopping && this.act?.until !== Infinity) this.begin();
    const A = this.act!;
    if (this.stopping) { /* at home: nothing takes it away */ } else {
    if (inp.threat === "flee" && t > this.settleUntil) { this.flee(inp); return; }
    if (inp.threat) this.startle();
    if (!inp.settling) {
      // hold still and it comes to your fingertip; point at a flower and it goes there next
      if (inp.fingerStill > 1.2 && inp.finger && !inp.pointFlower && A.kind !== "finger" && t > this.fingerCD && t > this.settleUntil + 0.4) { this.flyTo({ kind: "finger", name: "fingertip", pos: v3.add(inp.finger, [0, 0, LIFT]) }, "visit", 0, inp); return; }
      if (A.kind === "finger" && (!inp.finger || (inp.fingerStill < 0.05 && inp.speed > 140) || t > A.until)) { this.fingerCD = t + 6; this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
      if (inp.pointFlower && inp.pointHeld > 0.6 && this.perch.ref !== inp.pointFlower && t > this.settleUntil + 0.6 && A.kind !== "finger") { this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
      if (t > A.until && t > this.settleUntil) { this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
      // the governor may ask it off the text (its wings over the subdomain row)
      if (inp.mustLeave && t > this.settleUntil) { this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
    }
    }
    const breath = Math.sin((t * 2 * Math.PI) / 3.4) * 0.5 + 0.5;
    if (A.kind === "feed") {
      state = "FEEDING";
      tongueT = t > this.settleUntil ? 1 : 0;
      if (this.perch.ref) this.perch.ref.nectar = Math.max(0, this.perch.ref.nectar - dt / 9);
      const k = (((t - A.until) % 2.8) + 2.8) % 2.8;
      thT = (k < 0.9 ? lerp(84, 48, Math.sin((Math.PI * k) / 0.9)) : 84) * DEG;
      w = 3.2;
    } else if (A.kind === "bask" || A.kind === "finger") {
      state = A.kind === "finger" ? "ON YOUR FINGER" : sun > 0.25 ? (this.temp < 31 ? "WARMING" : "BASKING") : "RESTING";
      if (sun > 0.25 || A.kind === "finger") thT = (this.cooling ? 46 - 5 * breath : 4 + 9 * breath) * DEG;
      else thT = (40 + 8 * breath) * DEG;
      w = 3.2;
    } else {
      state = "RESTING";
      const k = (t * 0.7) % 3;
      if (k < 0.4 && !this.stopping) thT = 50 * DEG;
    }
    if (inp.finger && inp.cursorDist < 0.6 && inp.speed < 650 && A.kind !== "finger") { thT = Math.max(thT, 58 * DEG); state = "WARY"; w = 3.2; }
    // home on a stop: the folded rest pose, reached briskly and held
    // home: the folded rest pose, closed at the prototype's quickest wing spring (its alert, 11 rad/s)
    if (this.stopping) { thT = 84 * DEG; w = 11; z = 1; }
    if (t < this.settleUntil) state = "SETTLING";
    if (t < this.alertUntil) { thT = 86 * DEG; w = 11; z = 1; state = "ALERT"; }
    let flick: number | null = null;
    if (this.display) {
      const k = Math.min(4, Math.floor((t - this.display.t0) / 0.42));
      flick = [4, 40, 4, 4, 4][k]! * DEG;
      state = "DISPLAY";
      if (t - this.display.t0 > 2.2) { this.display = null; this.lastDisplayEnd = t; }
    }
    const tF = flick ?? thT, tH = flick != null ? flick + 4 * DEG : thT - (thT > 60 * DEG ? 7 : 3) * DEG;
    this.thF.set(tF, flick != null ? 13 : w, flick != null ? 0.75 : z);
    this.thH.set(tH, flick != null || this.stopping ? 10 : w * 0.66, flick != null ? 0.8 : z);
    this.thF.step(dt);
    this.thH.step(dt);
    // prototype: lerp 0.1 per frame
    const kt = follow60(0.1, dt);
    this.twF = lerp(this.twF, 0, kt);
    this.twH = lerp(this.twH, 0, kt);
    let yawT = this.perchYaw;
    if (inp.sunPlate && sun > 0.25 && A.kind !== "feed") {
      const dx = inp.sunPlate[0] - this.pos[0], dy = inp.sunPlate[1] - this.pos[1];
      yawT = this.perchYaw + clamp(wrapAngle(Math.atan2(dx, -dy) - this.perchYaw), -0.6, 0.6);
    }
    // home on a stop it turns side-on briskly (the prototype turns at 2.3 rad/s)
    this.yaw.set(this.yaw.x + wrapAngle(yawT - this.yaw.x), this.stopping ? 2.6 : 2.3, 1);
    // home: pitch and roll level at the prototype's quickest (its constructor's 5 and 4 rad/s)
    this.pitch.set(A.kind === "feed" ? -0.12 : 0, this.stopping ? 5 : 4, 1);
    this.roll.set(0, this.stopping ? 4 : 3, 1);
    this.ant.set(state === "WARY" || state === "ALERT" || state === "DISPLAY" ? 0.4 : A.kind === "finger" ? 0.25 : 0, 9, 0.7);
    this.tongue.set(tongueT, 3, 1);
    if (A.kind === "finger" && inp.finger) this.perch.pos = v3.add(inp.finger, [0, 0, LIFT]);
    this.pos = [...this.perch.pos];
    this.vel = [0, 0, 0];
    this.state = state;
  }

  private updateFlight(dt: number, inp: SimInput) {
    const t = this.t, f = this.flight!, rand = this.rand;
    // a stop sends it home on the direct flight, even if it was already on its way there
    if (this.stopping && this.centre && (this.perch.ref !== this.centre || f.kind !== "home")) { this.goHome(inp); return; }
    if (inp.threat === "flee" && f.kind !== "flee" && t - f.t0 > 0.6) { this.flee(inp); return; }
    if (!inp.settling) {
      // in the air it changes its mind: your fingertip, a flower you point at
      if (inp.fingerStill > 1.2 && inp.finger && !inp.pointFlower && this.perch.kind !== "finger" && t > this.fingerCD) { this.flyTo({ kind: "finger", name: "fingertip", pos: v3.add(inp.finger, [0, 0, LIFT]) }, "visit", 0, inp); return; }
      if (this.perch.kind === "finger") {
        if (!inp.finger || (inp.speed > 140 && inp.fingerStill < 0.05)) { this.fingerCD = t + 6; this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
        this.perch.pos = v3.add(inp.finger, [0, 0, LIFT]);
      } else if (inp.pointFlower && inp.pointHeld > 0.6 && this.perch.ref !== inp.pointFlower) { this.flyTo(this.choose(inp.pointFlower), "travel", 0, inp); return; }
      else this.world.refresh(this.perch);
    } else if (this.perch.kind !== "finger") this.world.refresh(this.perch);
    else if (this.perch.kind === "finger" && inp.finger) this.perch.pos = v3.add(inp.finger, [0, 0, LIFT]);
    const landing = f.i >= f.wps.length || t - f.t0 > 16;
    // move slowly near it in the air and it follows you for a while
    const follow = !landing && f.kind !== "flee" && !!inp.finger && inp.speed > 30 && inp.speed < 500 && v3.len(v3.sub(inp.finger, this.pos)) < 1.6 && f.followed < 6;
    if (follow) f.followed += dt;
    let target: Vec3 = landing ? this.perch.pos : follow ? v3.add(inp.finger!, [0.35 * Math.cos(t * 0.9), -0.2, 0.25 + 0.15 * Math.sin(t * 1.3)]) : f.wps[f.i]!;
    if (!landing) target = inp.lower(target);
    const dx = v3.sub(target, this.pos), dist = v3.len(dx);
    // a calm rhythm: a few slow beats, then a glide on still wings
    if (!landing && t > this.rhythm.until) { const g = !this.rhythm.gliding; this.rhythm = { gliding: g, until: t + (g ? 0.7 + rand() * 0.8 : (2 + Math.floor(rand() * 3)) / 2.2) }; }
    const home = f.kind === "home";
    // going home it beats steadily: it is going somewhere
    const glide = this.rhythm.gliding && !landing && !home;
    this.env = lerp(this.env, glide ? 0.1 : 1, 1 - Math.exp(-dt * 3));
    // home: it lands briskly but never faster than the prototype's fastest flight (1.1 units/s)
    const speed = landing ? (home ? clamp(dist * 1.6, 0.15, HOME_SPEED) : clamp(dist * 1.3, 0.12, 0.6)) : f.kind === "flee" ? 1.1 : home ? clamp(v3.len(v3.sub(this.perch.pos, this.pos)) * 1.6, 0.3, HOME_SPEED) : follow ? 0.55 : 0.72;
    const des = v3.scale(v3.norm(dx), speed);
    des[2] += landing || home ? 0 : glide ? -0.1 : 0.08;
    // card: close under the text it sinks (and does not climb into it)
    if (this.sink > 0) des[2] = Math.min(des[2], -0.6 * this.sink);
    // home: it turns onto its way at the prototype's landing responsiveness (2.2/s)
    const k = Math.min(1, dt * (landing || home ? 2.2 : 1.4));
    this.vel = v3.add(this.vel, v3.scale(v3.sub(des, this.vel), k));
    // (home: straight there, without the wandering drift)
    const j = home ? 0 : landing ? Math.min(1, dist * 2) : 1;
    this.vel[0] += (Math.sin(t * 1.3) + 0.5 * Math.sin(t * 2.1 + 1)) * 0.3 * dt * j;
    this.vel[1] += (Math.cos(t * 1.1) + 0.4 * Math.sin(t * 1.9 + 2)) * 0.3 * dt * j;
    this.vel[2] += Math.sin(t * 1.7 + 0.5) * 0.18 * dt * j;
    this.pos = v3.add(this.pos, v3.scale(this.vel, dt));
    // the final capture onto the perch; home: from 0.3 at 3.5/s (its fastest, 1.05 units/s, is under 1.1)
    if (landing && dist < (home ? 0.3 : 0.45)) {
      const a = 1 - Math.exp(-dt * (home ? 3.5 : 2.2)), np = v3.add(this.pos, v3.scale(v3.sub(this.perch.pos, this.pos), a));
      this.vel = v3.scale(v3.sub(np, this.pos), 1 / Math.max(dt, 1e-3));
      this.pos = np;
    }
    const B = { x: FLY.x * 1.05, y: FLY.y * 1.05, z: FLY.z * 1.05 };
    this.pos[0] = clamp(this.pos[0], -B.x, B.x);
    this.pos[1] = clamp(this.pos[1], -B.y, B.y);
    this.pos[2] = clamp(this.pos[2], 0.12, B.z);
    if (!landing && !follow && dist < 0.25) f.i++;
    // flapping: slow, deep beats; the hindwing lags the forewing, wings twist at stroke reversal
    const near = landing ? clamp(dist / 0.4, 0, 1) : 1;
    this.freq = lerp(this.freq, landing ? lerp(1.5, 2.2, near) : glide ? 1.4 : f.kind === "flee" ? 3 : 2.2, 1 - Math.exp(-dt * 2));
    this.phase += 2 * Math.PI * this.freq * dt;
    const e = this.env, mid = lerp(12, 26, e) * DEG;
    // card: near the card's foot the downstroke is shallower (the stroke's top is unchanged)
    // and near the card's text the upstroke is shallower (its wingtips stay clear of the subdomain row)
    const amp = Math.min(lerp(30, 50, near) * e * DEG, Math.max(0, mid - Math.max(this.thMin, lerp(-Math.PI / 2, 0.15, this.low))), Math.max(0, lerp(Math.PI / 2, mid + 0.05, this.high) - mid));
    this.flapMid = mid;
    this.flapAmp = amp;
    this.thF.x = mid + amp * Math.sin(this.phase);
    this.thH.x = mid - 2 * DEG + amp * 0.9 * Math.sin(this.phase - 0.55);
    this.thF.v = this.thH.v = 0;
    this.thF.target = this.thF.x;
    this.thH.target = this.thH.x;
    this.twF = 0.26 * e * Math.cos(this.phase);
    this.twH = 0.2 * e * Math.cos(this.phase - 0.55);
    const sp = Math.hypot(this.vel[0], this.vel[1]);
    if (sp > 0.05) {
      // home: it flies side-on (its way home runs along x), so it touches down already in its rest heading
      const side = Math.abs(wrapAngle(Math.PI / 2 - this.yaw.x)) <= Math.abs(wrapAngle(-Math.PI / 2 - this.yaw.x)) ? Math.PI / 2 : -Math.PI / 2;
      const yt = home ? side : Math.atan2(-this.vel[0], this.vel[1]), prev = this.yaw.target;
      this.yaw.set(this.yaw.x + wrapAngle(yt - this.yaw.x), 2.6, 1);
      this.roll.set(clamp((-wrapAngle(this.yaw.target - prev) / Math.max(dt, 1e-3)) * 0.12, -0.35, 0.35), 2.5, 1);
    }
    // card: near the card's foot it climbs less nose-up (its hindwings would sink past the edge)
    this.pitch.set(clamp(0.12 + this.vel[2] * 0.4, -0.15, lerp(0.4, -0.05, this.low)), 2.5, 1);
    this.ant.set(0.15, 9, 0.7);
    this.tongue.set(0, 4, 1);
    this.state = landing ? "LANDING" : follow ? "FOLLOWING" : f.kind === "flee" ? "FLEEING" : f.kind === "visit" ? "COMING TO YOU" : home ? "GOING HOME" : "EXPLORING";
    if (landing && dist < 0.03) {
      // touchdown: wings snap shut, then settle
      this.mode = "perched";
      this.pos = [...this.perch.pos];
      this.vel = [0, 0, 0];
      this.flight = null;
      this.visits++;
      // home: settles sooner (the rest pose's own springs, at the prototype's rates, close the wings)
      const quick = f.kind === "home";
      this.thF.set(84 * DEG, 3.2, 0.9);
      this.thH.set(78 * DEG, 2.4, 0.9);
      this.settleUntil = t + (quick ? 0.5 : 1.0);
      this.state = "SETTLING";
      this.begin();
    }
  }

  /** Stop: abandon what it is doing and fly to the centre flower (06, after founder review). */
  private goHome(inp: SimInput) {
    const c = this.centre;
    if (!c) return;
    if (this.flying && this.flight?.kind === "home") return;
    this.display = null;
    this.flyTo({ kind: "flower", ref: c, name: c.name, pos: c.perchAt(this.world.t) }, "home", 0, inp);
  }
  /** The centre pose, snapped: on the centre flower, wings folded, side-on, everything at rest. */
  snapHome() {
    const c = this.centre;
    if (!c) return;
    this.stopping = true;
    this.perch = { kind: "flower", ref: c, name: c.name, pos: c.perchAt(this.world.t) };
    this.mode = "perched";
    this.flight = null;
    this.pos = [...this.perch.pos];
    this.vel = [0, 0, 0];
    this.act = { kind: "rest", until: Infinity };
    // always the same heading, so every snapped centre pose is the still, to the pixel
    this.perchYaw = Math.PI / 2;
    const set = (sp: Spring, x: number) => { sp.x = sp.target = x; sp.v = 0; };
    set(this.thF, 84 * DEG); set(this.thH, 77 * DEG); set(this.yaw, this.perchYaw); set(this.pitch, 0); set(this.roll, 0);
    set(this.ant, 0); set(this.sun, 0); set(this.tongue, 0);
    this.prevF = this.thF.x; this.prevH = this.thH.x;
    this.twF = this.twH = this.bendF = this.bendH = 0;
    this.sweepF = 24 * DEG * clamp((this.thF.x - 45 * DEG) / (40 * DEG), 0, 1);
    this.display = null; this.flash = 0; this.alertUntil = 0; this.settleUntil = this.t; this.env = 1; this.phase = 0; this.freq = 0;
    this.state = "RESTING";
  }

  bodyMatrix(): Mat4 {
    const bob = this.flying ? 0.035 * BS * this.env * Math.sin(this.phase + Math.PI / 2) : 0;
    return M4.mul(M4.T(this.pos[0], this.pos[1], this.pos[2] + bob), M4.mul(M4.rz(this.yaw.x), M4.mul(M4.rx(this.pitch.x), M4.mul(M4.ry(this.roll.x), new Float32Array([BS, 0, 0, 0, 0, BS, 0, 0, 0, 0, BS, 0, 0, 0, 0, 1])))));
  }
  wingPoint(kind: WingKind, u0: number, v0: number, side: number, B: Mat4): Vec4 {
    const sw = kind === "fore" ? this.sweepF : 0, u = u0 * Math.cos(sw) - v0 * Math.sin(sw), v = u0 * Math.sin(sw) + v0 * Math.cos(sw);
    const th = (kind === "fore" ? this.thF.x : this.thH.x) + (kind === "fore" ? this.bendF : this.bendH) * u * u;
    const tw = kind === "fore" ? this.twF : this.twH, vc = WING[kind].vc;
    const p = [side * (HINGE + u * Math.cos(th)), -v, 0.025 + u * Math.sin(th) + tw * (v - vc) * u];
    return M4.apply(B, p);
  }
}

/** Going home on a stop, units/s: the prototype's fastest flight (its flee), never faster. */
export const HOME_SPEED = 1.1;
