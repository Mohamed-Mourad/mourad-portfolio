/*
  The lab, ported from experiments/creatures/worlds/spider/index.html (classes Arm and Lab):
  the parts and machines, the LEDs, the breadboard and its celebration, and the desk arm that
  runs the supply line (bin to hand-off pad, QC checks, recycling a full row, tidying strays),
  planning around the spider with full capsule clearance. Unchanged except: its own seeded
  random numbers, blink rates from `blink` (06 section 6), and a settle (touch sleep, card mode)
  that lets the arm finish its job but start no new one.
*/
import { Spring, clamp, lerp, v3, type Vec2, type Vec3 } from "../engine/math";
import { Spider, type Cap, type SpiderInput, type Stand } from "./spider";
import { ARMB, BENCH, BIN_SLOTS, BOARD, DOCK, MOTOR, OBST, PAD, POI, SOCKETS, SS, d2, ik2, segDist, type Blink, type P2, type Poi } from "./world";

export type Led = {
  pos: Vec3; state: "bin" | "board" | "bench" | "pad" | "held" | "arm" | "falling"; rot: number; lit: Spring; socket: number;
  claimed: boolean | "arm"; id: number; slot?: number; dropped?: boolean; offered?: boolean; vz?: number;
};
type Job = {
  kind: string; led?: Led; to?: number | "pad" | "spot"; sock?: number; spot?: Vec3; phase?: string; t: number; fast?: boolean; wait?: number;
};
export type LabInput = { laser: Vec3 | null; laserSpeed: number; laserStill: number; threat?: boolean; circle?: number; tapSpider?: boolean; drop?: Vec2; settling?: boolean; stop?: boolean };
/** Where the arm parks (its start pose): over the bench's back, clear of the spider's mark. */
const PARK: Vec3 = [ARMB.c[0] + 0.3, ARMB.c[1] - 0.25, 0.45];

// ================================================================ the desk arm
// The arm runs the bench's supply chain: it takes LEDs from the parts bin and sets them on the hand-off pad for the
// spider, checks each LED the spider plugs in, puts the full row back in the bin for the next round, and tidies stray
// parts off the bench. It never swings through the spider: it travels high over it and waits for it to move away.
export class Arm {
  T = [0, 1, 2].map((i) => new Spring([ARMB.c[0] + 0.3, ARMB.c[1] - 0.25, 0.45][i]!, 4, 0.95));
  grip = new Spring(0.5, 10, 0.8);
  cam = new Spring(0.4, 6, 1);
  mode = "idle";
  t = 0;
  queue: Led[] = [];
  job: Job | null = null;
  frozen = 0;
  state = "IDLE";
  say = "";
  caughtT = -99;
  bumpPt: Vec3 = [0, 0, 0];
  blocked = false;
  /** Card: the highest the wrist may sit over a bench point (world z), from the band camera; null on the stage. */
  ceiling: ((x: number, y: number) => number) | null = null;
  free() { return this.mode === "idle" && !this.job; }
  bump(p: Vec3) { this.mode = "bump"; this.bumpPt = p; }
  release() { if (this.mode === "bump") this.mode = "idle"; }
  tip(): Vec3 { return [this.T[0]!.x, this.T[1]!.x, this.T[2]!.x]; }
  plan(lab: Lab): Job | null {
    const sp = lab.spider;
    while (this.queue.length) { const led = this.queue.shift()!; const slot = lab.binSlot(); if (led.state === "board" && slot >= 0) return { kind: "RECYCLING", led, to: slot, t: 0 }; }
    const stray = lab.leds.find((l) => l.state === "bench" && !l.claimed && !l.offered && d2(l.pos, ARMB.c) < 1.14 && d2(l.pos, sp.p) > 0.4);
    if (stray) { const to = lab.padFree() && lab.needParts() ? "pad" : lab.binSlot(); if (to !== -1) return { kind: "TIDYING", led: stray, to, t: 0 }; }
    if (lab.padFree() && lab.needParts()) { const led = lab.leds.find((l) => l.state === "bin"); if (led) return { kind: "SUPPLYING", led, to: "pad", t: 0 }; }
    while (lab.inspect.length) { const s = lab.inspect.shift()!; const led = lab.board[s]; if (led) return { kind: "QC CHECK", sock: s, led, t: 0 }; }
    return null;
  }
  update(dt: number, inp: LabInput, lab: Lab, R: boolean) {
    const t = (this.t += dt), sp = lab.spider, sc = sp.center(); let T: Vec3 | null = null, g = 0.5, w = 5, state = "IDLE", camT = 0.35; this.say = t - this.caughtT < 1.5 ? "CAUGHT" : "";
    if (this.frozen > 0) { this.frozen -= dt; this.state = "HOLD"; return; }
    // stop (card, prompt 05): drop the plan; a part in the gripper is set down in the bin (or on the pad), then it parks
    if (inp.stop) {
      if (this.mode === "bump") this.mode = "idle";
      this.queue = [];
      const Jc = this.job;
      if (Jc && Jc.led && Jc.led.state === "arm") {
        if (Jc.kind !== "PUTTING DOWN") {
          // into the bin if it has room, else onto the bench beside the spider's mark, clear of its legs
          const slot = lab.binSlot(), a = this.tip();
          Jc.kind = "PUTTING DOWN"; Jc.to = slot >= 0 ? slot : "spot"; Jc.spot = [a[0] < 0 ? -0.9 : 0.9, 0.3, 0]; Jc.fast = true;
          if (Jc.phase !== "release") { Jc.phase = "travel"; Jc.t = t; }
        }
      } else if (Jc && !(Jc.phase === "release" || Jc.phase === "clear")) { if (Jc.led && Jc.led.claimed === "arm") Jc.led.claimed = false; this.job = null; }
    }
    // travel height: low and quick on an open bench, high over the spider when it is under the path
    const travel = (to: P2) => {
      const a = this.tip(), ax = to[0]! - a[0], ay = to[1]! - a[1], L2 = ax * ax + ay * ay || 1e-9, u = clamp(((sc[0] - a[0]) * ax + (sc[1] - a[1]) * ay) / L2, 0, 1);
      return Math.hypot(a[0] + ax * u - sc[0], a[1] + ay * u - sc[1]) < 0.75 ? 0.7 : 0.36;
    };
    // a part you drop is the most interesting thing on the bench: the arm drops what it is doing (unless it is holding something),
    // swings over fast and tries to catch it in the air; if it lands first it snatches it off the bench
    if (!R && this.mode !== "bump" && !inp.stop) {
      const drop = lab.leds.find((l) => (l.state === "falling" || (l.state === "bench" && l.dropped)) && !l.claimed && d2(l.pos, ARMB.c) < 1.14 && (l.state === "falling" || d2(l.pos, sc) > 0.35));
      const Jc = this.job, busy = Jc && Jc.led && Jc.led.state === "arm";
      if (drop && !busy && !(Jc && Jc.fast)) {
        if (Jc && Jc.led && Jc.led.claimed === "arm" && Jc.kind !== "QC CHECK") { Jc.led.claimed = false; if (Jc.kind === "RECYCLING") this.queue.unshift(Jc.led); }
        const to = lab.padFree() && lab.needParts() ? "pad" : lab.binSlot();
        this.job = { kind: drop.state === "falling" ? "CATCHING" : "FETCHING", led: drop, to: to === -1 ? "pad" : to, phase: drop.state === "falling" ? "catch" : "reach", t, fast: true }; drop.claimed = "arm";
      }
    }
    // a settle (touch sleep) lets the arm finish what it is doing but start nothing new
    if (!this.job && this.mode !== "bump" && !R && !inp.settling && !inp.stop) { this.job = this.plan(lab); if (this.job) { this.job.phase = "reach"; this.job.t = t; if (this.job.led && this.job.kind !== "QC CHECK") this.job.led.claimed = "arm"; } }
    if (R && !this.job && this.mode !== "bump") { const j = this.plan(lab); if (j && j.led && j.kind !== "QC CHECK") this.instant(j, lab); }
    const J = this.job, led0 = J && J.led;
    if (J && J.kind === "QC CHECK" && J.sock != null && J.led) {
      state = "QC CHECK"; const S = SOCKETS[J.sock]!; T = [S[0], S[1] + 0.02, 0.16]; camT = 1; g = 0.2;
      if (t - J.t > 0.9) { this.say = `LED ${J.led.id} PASS`; lab.qc = { sock: J.sock, t }; }
      if (t - J.t > 2.1 || !lab.board[J.sock]) this.job = null;
    } else if (J && J.led) {
      const led = J.led, dest: Vec3 = J.to === "pad" ? [PAD[0], PAD[1], 0] : J.to === "spot" ? J.spot! : BIN_SLOTS[J.to as number]!; state = J.kind;
      const src = led.pos, hold = led.state === "arm";
      if (!hold && led.claimed !== "arm" && J.phase !== "release" && J.phase !== "clear") { this.job = null; } // the spider got there first
      else if (J.phase === "catch") {
        state = "CATCHING"; g = 1; w = 9; camT = 1;
        if (led.state === "falling") { T = [src[0], src[1], Math.max(0.1, src[2] + 0.055 - 0.12)]; if (v3.len(v3.sub(this.tip(), [src[0], src[1], src[2] + 0.055])) < 0.07) { led.state = "arm"; led.dropped = false; this.say = "CAUGHT"; this.caughtT = t; J.phase = "travel"; J.t = t; } }
        else { J.phase = "reach"; J.kind = "FETCHING"; }
      } else if (J.phase === "reach") { T = [src[0], src[1], J.fast ? Math.max(0.2, travel(src) - 0.1) : travel(src)]; g = 1; if (J.fast) w = 8; if (v3.len(v3.sub(this.tip(), T)) < (J.fast ? 0.06 : 0.04)) { J.phase = "down"; J.t = t; } }
      else if (J.phase === "down") { T = [src[0], src[1], src[2] + 0.05]; g = 1; if (J.fast) w = 8; if (t - J.t > (J.fast ? 0.15 : 0.35) && v3.len(v3.sub(this.tip(), T)) < 0.03) { J.phase = "grip"; J.t = t; } }
      else if (J.phase === "grip") { T = [src[0], src[1], src[2] + 0.05]; g = 0; if (t - J.t > (J.fast ? 0.12 : 0.2)) { if (led.state === "board") lab.unplug(led); led.state = "arm"; led.dropped = false; J.phase = "travel"; J.t = t; } }
      else if (J.phase === "travel") { T = [dest[0], dest[1], travel(dest)]; g = 0; w = 4.6; if (v3.len(v3.sub(this.tip(), T)) < 0.04) { J.phase = "lower"; J.t = t; } }
      else if (J.phase === "lower") { T = [dest[0], dest[1], dest[2] + 0.06]; g = 0; if (t - J.t > (inp.stop ? 0.15 : 0.35) && v3.len(v3.sub(this.tip(), T)) < 0.03) { J.phase = "release"; J.t = t; } }
      else if (J.phase === "release") { T = [dest[0], dest[1], dest[2] + 0.06]; g = 1; if (t - J.t > (inp.stop ? 0.08 : 0.15) && led.state === "arm") this.place(led, J.to!, lab); if (t - J.t > (inp.stop ? 0.16 : 0.3)) { J.phase = "clear"; J.t = t; } }
      else if (J.phase === "clear") { T = [dest[0], dest[1], 0.32]; g = 0.6; if (t - J.t > (inp.stop ? 0.12 : 0.3)) this.job = null; }
      if (led.state === "arm") { const a = this.tip(); led.pos = [a[0], a[1], a[2] - 0.055]; }
    } else if (this.mode === "bump") { T = [this.bumpPt[0], this.bumpPt[1], this.bumpPt[2] + 0.05]; g = 0; state = "FIST BUMP"; camT = 1; }
    else if (inp.laser && d2(inp.laser, ARMB.c) < 1.14 && d2(inp.laser, ARMB.c) > 0.18 && d2(inp.laser, sc) > 0.4) { const L = inp.laser; T = [L[0], L[1], 0.2 + 0.03 * Math.sin(t * 2)]; g = 0.55 + 0.45 * Math.sin(t * 4); state = "TRACKING"; camT = 1; }
    else if (inp.stop) { T = [PARK[0], PARK[1], PARK[2]]; g = 0.5; w = 6; state = "PARKED"; camT = 0.35; }
    else { // nothing to do: it keeps its camera on the spider, from above and to one side, at a polite distance
      const d = [sc[0] - ARMB.c[0], sc[1] - ARMB.c[1]] as const, l = Math.hypot(d[0], d[1]) || 1, reach = Math.min(0.7, Math.max(0.25, l - 0.6));
      T = [ARMB.c[0] + (d[0] / l) * reach + 0.04 * Math.sin(t * 0.7), ARMB.c[1] + (d[1] / l) * reach, 0.6 + 0.04 * Math.sin(t * 0.5)]; g = 0.45 + 0.08 * Math.sin(t * 0.9); w = 2.2; state = "WATCHING"; camT = 0.7;
    }
    if (!T) T = this.tip();
    // never through the spider: the whole arm (every link, not only the tool) is tested against the spider's legs and body.
    // If the wanted pose would touch it, the arm rises; if rising is not enough it draws back; failing that it parks upright, turned away.
    this.blocked = false;
    if (sp.caps && !R) {
      const caps = sp.caps, skip = state === "FIST BUMP" ? "R1" : null, ahead: Vec3 = [sp.v[0] * 0.5, sp.v[1] * 0.5, 0], capsA: Cap[] = caps.map(([p, q, r, g]) => [v3.add(p, ahead), v3.add(q, ahead), r, g]);
      const ok = (P: Vec3) => this.clearance(P, caps, skip) > 0.06 && this.clearance(P, capsA, skip) > 0.04;
      if (!ok(this.reach(T))) {
        this.blocked = true; let found: Vec3 | null = null;
        for (const dz of [0.12, 0.24, 0.36, 0.5, 0.64]) { const P = this.reach([T[0], T[1], Math.min(0.84, T[2] + dz)]); if (ok(P)) { found = this.reach([P[0], P[1], P[2] + 0.1]); break; } }
        if (!found) { const d = [T[0] - ARMB.c[0], T[1] - ARMB.c[1]] as const; for (const k of [0.7, 0.45, 0.25]) { const P = this.reach([ARMB.c[0] + d[0] * k, ARMB.c[1] + d[1] * k, 0.78]); if (ok(P)) { found = P; break; } } }
        if (!found) { const a = Math.atan2(sc[1] - ARMB.c[1], sc[0] - ARMB.c[0]) + Math.PI; found = [ARMB.c[0] + Math.cos(a) * 0.18, ARMB.c[1] + Math.sin(a) * 0.18, 0.84]; }
        T = found; w = Math.max(w, 6);
        if (J) {
          J.t = t; state = "WAITING"; J.wait = (J.wait || 0) + dt;
          // kept waiting at the pad by a spider standing over it: set the part down somewhere clear for it instead
          if (J.to === "pad" && J.wait > 1.2 && led0 && led0.state === "arm") { const s = lab.clearSpot(sc); if (s) { J.to = "spot"; J.spot = s; J.phase = "travel"; J.wait = 0; } }
          if (J.kind === "QC CHECK" && J.wait > 3) this.job = null;
        }
      }
      // already touching (the spider walked into it): get out of the way upward first
      if (this.clearance(this.tip(), caps, skip) < 0.05 || this.clearance(this.tip(), capsA, skip) < 0.03) { const a = this.tip(); T = this.reach([a[0], a[1], a[2] + 0.3]); w = 9; }
    }
    if (inp.stop) w = Math.max(w, 6.5); // a stop is brisk: finish the move and park within the 4 s
    this.state = state;
    T = this.reach(T);
    this.T.forEach((s, i) => { s.set(T[i]!, w, 0.95); if (R) s.snap(); else s.step(dt); });
    this.grip.set(g); this.cam.set(camT); for (const s of [this.grip, this.cam]) if (R) s.snap(); else s.step(dt);
  }
  place(led: Led, to: number | "pad" | "spot", lab: Lab) {
    void lab;
    led.claimed = false; led.offered = false;
    if (to === "pad") { led.state = "pad"; led.pos = [PAD[0], PAD[1], 0]; }
    else if (to === "spot") { led.state = "bench"; led.offered = true; const s = this.job?.spot ?? led.pos; led.pos = [s[0], s[1], s[2]]; }
    else { led.state = "bin"; led.slot = to; const b = BIN_SLOTS[to]!; led.pos = [b[0], b[1], b[2]]; }
  }
  /** Card (prompt 05): parked and still. */
  atRest() { return !this.job && this.mode === "idle" && this.frozen <= 0 && [...this.T, this.grip, this.cam].every((s) => s.settled(2e-3)); }
  /** Card (prompt 05): parked at once (the centre pose); a part in the gripper goes to the bin, or the pad. */
  park(lab: Lab) {
    const J = this.job;
    if (J && J.led && J.led.state === "arm") { const slot = lab.binSlot(); this.place(J.led, slot >= 0 ? slot : "pad", lab); }
    else if (J && J.led && J.led.claimed === "arm") J.led.claimed = false;
    this.job = null; this.queue = []; this.mode = "idle"; this.frozen = 0; this.say = ""; this.state = "PARKED";
    const T = this.reach(PARK); this.T.forEach((s, i) => { s.set(T[i]!); s.snap(); });
    this.grip.set(0.5); this.grip.snap(); this.cam.set(0.35); this.cam.snap();
  }
  instant(j: Job, lab: Lab) { if (!j.led || j.to == null) return; if (j.led.state === "board") lab.unplug(j.led); this.place(j.led, j.to, lab); }
  // the chain: base, shoulder, elbow, wrist, tool point
  // Card (review): the wrist (tool point + 0.13, plus its 0.04 drum) stays under the ceiling, so the gripper and what it holds stay in the band.
  reach(T: Vec3): Vec3 {
    const dv = [T[0] - ARMB.c[0], T[1] - ARMB.c[1]] as const, dl = Math.hypot(dv[0], dv[1]) || 1e-6, k = clamp(dl, 0.12, 1.16) / dl, x = ARMB.c[0] + dv[0] * k, y = ARMB.c[1] + dv[1] * k;
    const hi = this.ceiling ? Math.max(0.05, Math.min(0.86, this.ceiling(x, y) - 0.17)) : 0.86;
    return [x, y, clamp(T[2], 0.05, hi)];
  }
  // the least gap between any link of the arm, posed with its tool at T, and any part of the spider
  clearance(T: Vec3, caps: Cap[], skip: string | null = null) {
    const J = this.joints(T), W1 = v3.add(J.W, [0, 0, -0.06]), links: Array<[Vec3, Vec3, number]> = [[J.S, J.E, 0.05], [J.E, J.W, 0.04], [J.W, W1, 0.03], [W1, J.T, 0.035]];
    let m = 9; for (const [a, b, r] of links) for (const [p, q, rr, tag] of caps) { if (skip && tag === skip) continue; const d = segDist(a, b, p, q) - r - rr; if (d < m) m = d; } return m;
  }
  joints(Tin?: Vec3) {
    const T = Tin || this.tip(), yaw = Math.atan2(T[1] - ARMB.c[1], T[0] - ARMB.c[0]), S: Vec3 = [ARMB.c[0], ARMB.c[1], ARMB.ped + 0.19];
    const W: Vec3 = [T[0], T[1], T[2] + 0.13];
    let [E, W2] = ik2(S, W, ARMB.l1, ARMB.l2, [0, 0, 1]);
    // Card (review): an elbow that would rise past the ceiling bends forward instead of up, just as far as it must
    const C = this.ceiling;
    if (C && E[2] + 0.052 > C(E[0], E[1])) {
      const bend = (t: number): Vec3 => v3.norm([0, -t, 1 - t]);
      let lo = 0, hi = 1;
      for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2, [e] = ik2(S, W, ARMB.l1, ARMB.l2, bend(m)); if (e[2] + 0.052 > C(e[0], e[1])) lo = m; else hi = m; }
      [E, W2] = ik2(S, W, ARMB.l1, ARMB.l2, bend(hi));
    }
    return { yaw, S, E, W: W2, T: [W2[0], W2[1], W2[2] - 0.13] as Vec3 };
  }
}

// ================================================================ the lab: the spider, the arm, the parts and machines
export class Lab {
  spider: Spider;
  arm = new Arm();
  t = 0;
  prop = 0;
  propV = new Spring(0, 1.6, 1);
  btn = new Spring(0, 30, 0.6);
  motorT = -9;
  btnT = -9;
  charging = false;
  dockGlow = new Spring(0, 3, 1);
  board: Array<Led | null> = [null, null, null, null, null];
  leds: Led[] = [];
  celebrateT = -9;
  pendingReset = 0;
  inspect: number[] = [];
  qc: { sock: number; t: number } | null = null;
  constructor(private rand: () => number, private blink: Blink) {
    this.spider = new Spider(rand, blink);
    for (let i = 0; i < 5; i++) this.leds.push({ pos: [0, 0, 0], state: "bin", rot: rand() * 6.28, lit: new Spring(0, 6, 1), socket: -1, claimed: false, id: i + 1 });
    this.leds.forEach((l, i) => { if (i < 2) this.plug(l, i); else { l.slot = i; const b = BIN_SLOTS[i]!; l.pos = [b[0], b[1], b[2]]; } });
  }
  freeSocket() { return this.board.findIndex((b) => !b); }
  // the spider takes parts from the hand-off pad first, then strays on the bench
  freeLed(from: P2) { let best: Led | null = null, bd = 9; for (const l of this.leds) if ((l.state === "bench" || l.state === "pad") && !l.claimed) { const d = d2(l.pos, from) - (l.state === "pad" ? 1 : 0); if (d < bd) { bd = d; best = l; } } return best; }
  // an open spot on the bench, in the arm's reach and well away from the spider, to hand a part over
  clearSpot(sc: Vec3): Vec3 | null {
    for (let i = 0; i < 40; i++) {
      const p: Vec3 = [lerp(-0.6, 0.7, this.rand()), lerp(-0.1, 0.25, this.rand()), 0];
      if (d2(p, ARMB.c) < 1.1 && d2(p, sc) > 0.95 && d2(p, DOCK.c) > 0.3 && !(Math.abs(p[0] - BOARD.c[0]) < BOARD.hw + 0.06 && Math.abs(p[1] - BOARD.c[1]) < BOARD.hd + 0.06) && OBST.every(([c, r]) => d2(p, c) > r + 0.1) && this.leds.every((l) => d2(l.pos, p) > 0.12)) return p;
    }
    return null;
  }
  padFree() { return !this.leds.some((l) => l.state === "pad" || (l.state === "arm" && this.arm.job && this.arm.job.to === "pad")); }
  needParts() {
    const free = this.board.filter((b) => !b).length;
    const on = this.leds.filter((l) => l.state === "pad" || l.state === "held" || (l.state === "bench" && l.claimed !== "arm") || (l.state === "arm" && this.arm.job && (this.arm.job.to === "pad" || this.arm.job.to === "spot"))).length;
    return free > on;
  }
  binSlot() { for (let i = 0; i < BIN_SLOTS.length; i++) if (!this.leds.some((l) => (l.state === "bin" && l.slot === i) || (l.state === "arm" && this.arm.job && this.arm.job.to === i))) return i; return -1; }
  plug(led: Led, s: number) { led.state = "board"; led.socket = s; const q = SOCKETS[s]!; led.pos = [q[0], q[1], q[2]]; led.claimed = false; this.board[s] = led; }
  unplug(led: Led) { if (led.socket >= 0) this.board[led.socket] = null; led.socket = -1; }
  pressButton() { this.btnT = this.t; this.motorT = this.t; }
  motorIdle() { return this.t - this.motorT > 8; }
  // what the spider glances at when it has nothing to do
  interesting(): Vec3 { const c = Math.floor(this.t / 2.4) % 4; return c === 0 || c === 2 ? this.arm.tip() : c === 1 ? [MOTOR.c[0], MOTOR.c[1], 0.1] : [BOARD.c[0], BOARD.c[1], 0.04]; }
  // somewhere to stand `dist` from a point and face it: on the bench, clear of every machine; tried around the preferred side
  standNear(at: P2, dist: number, pref: number): Stand {
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8]) {
      const a = pref + k * 0.4, p: Vec2 = [at[0]! + Math.cos(a) * dist, at[1]! + Math.sin(a) * dist];
      if (Math.abs(p[0]) > Math.min(BENCH.x - 0.34, this.spider.xMax - 0.02) || p[1] < BENCH.yF + 0.43 || p[1] > BENCH.yB - 0.31) continue;
      if (OBST.some(([c, r]) => d2(p, c) < r + 0.27)) continue;
      return { p, face: Math.atan2(at[1]! - p[1], at[0]! - p[0]) };
    }
    // nowhere fully clear: the spot with the most room
    let best: Vec2 = [0, 0], bm = -9;
    for (let k = 0; k < 24; k++) {
      const xl = Math.min(BENCH.x - 0.34, this.spider.xMax - 0.02), a = (k / 24) * 6.283, p: Vec2 = [clamp(at[0]! + Math.cos(a) * dist, -xl, xl), clamp(at[1]! + Math.sin(a) * dist, BENCH.yF + 0.43, BENCH.yB - 0.31)];
      const m = Math.min(...OBST.map(([c, r]) => d2(p, c) - r)); if (m > bm) { bm = m; best = p; }
    }
    return { p: best, face: Math.atan2(at[1]! - best[1], at[0]! - best[0]) };
  }
  // what the laser is pointing at
  targetAt(L: Vec3): (Poi & { key: string }) | null {
    let best: (Poi & { key: string }) | null = null, bd = 9;
    for (const [k, P] of Object.entries(POI)) { const d = d2(L, P.at); if (d < P.r && d < bd) { bd = d; best = { ...P, key: k }; } }
    for (const l of this.leds) if (l.state !== "held" && l.state !== "arm") { const d = d2(L, l.pos); if (d < 0.07 && d < bd) { bd = d; best = { name: `LED ${l.id}`, at: [l.pos[0], l.pos[1], 0.03], r: 0.05, key: "led" + l.id }; } }
    if (d2(L, this.spider.p) < 0.16 * SS) best = null;
    return best;
  }
  update(dt: number, inp: LabInput, R: boolean) {
    const t = (this.t += dt); this.charging = false;
    const target = inp.laser ? this.targetAt(inp.laser) : null;
    const tip = this.arm.tip(), AJ = this.arm.joints();
    this.spider.dyn = ([[tip, 0.1], [AJ.W, 0.08]] as Array<[Vec3, number]>).filter(([q]) => q[2] < 0.42);
    const sin: SpiderInput = { laser: inp.laser, laserSpeed: inp.laserSpeed, laserStill: inp.laserStill, target, threat: inp.threat, circle: inp.circle, tapSpider: inp.tapSpider, settling: inp.settling, stop: inp.stop };
    this.spider.update(dt, sin, this, R);
    if (inp.threat) this.arm.frozen = 1.6;
    this.arm.update(dt, inp, this, R);
    // a full row of LEDs: a light chase, a little celebration, then the arm takes them out for the next round
    const full = this.board.every(Boolean);
    // stop: no celebration or QC blink, the motor spins down (faster, so it is still within the 4 s)
    if (inp.stop) { this.celebrateT = -99; this.qc = null; this.motorT = -99; this.propV.set(0, 6, 1); this.btnT = -99; } else this.propV.omega = 1.6;
    if (!inp.stop && full && t - this.celebrateT > 12 && !(this.arm.job && this.arm.job.kind !== "QC CHECK") && !this.arm.queue.length) {
      this.celebrateT = t; const sp = this.spider;
      if (!sp.estop && !sp.dance && !sp.carry) { sp.interrupt(this); sp.task = { kind: "celebrate", t0: sp.t }; }
      this.pendingReset = t + 2.6;
    }
    if (this.pendingReset && t > this.pendingReset) { this.pendingReset = 0; this.arm.queue = this.board.filter((b): b is Led => !!b); this.inspect = []; if (this.arm.job && this.arm.job.kind === "QC CHECK") this.arm.job = null; }
    const chase = t - this.celebrateT < 2.6;
    const qc = this.qc && t - this.qc.t < 0.9 ? this.qc : null;
    for (const l of this.leds) {
      // the chase runs one LED at a time along the row (8 steps a second: each LED lights 1.6 times a second)
      const on = l.state === "board" ? (chase ? (Math.floor((t - this.celebrateT) * 8) % 5 === l.socket ? 1 : 0.35) : qc && l.socket === qc.sock ? (Math.floor((t - qc.t) * this.blink.qc) % 2 ? 0.4 : 1) : 1) : 0;
      l.lit.set(on); if (R) l.lit.snap(); else l.lit.step(dt);
    }
    const spinning = t - this.motorT < 3.4; this.propV.set(spinning ? 22 : 0); this.btn.set(t - this.btnT < 0.35 ? 1 : 0);
    for (const s of [this.propV, this.btn]) if (R) s.snap(); else s.step(dt);
    this.prop += this.propV.x * dt;
    this.dockGlow.set(this.charging ? 1 : 0.15); if (R) this.dockGlow.snap(); else this.dockGlow.step(dt);
    if (inp.drop) {
      const [x, y] = inp.drop;
      this.leds.push({ pos: [x, y, 0.9], vz: 0, dropped: true, state: "falling", rot: this.rand() * 6.28, lit: new Spring(0, 6, 1), socket: -1, claimed: false, id: this.leds.length + 1 });
      if (this.leds.length > 9) { const old = this.leds.find((l) => l.state === "bench" && !l.claimed); if (old) this.leds.splice(this.leds.indexOf(old), 1); }
    }
    for (const l of this.leds) if (l.state === "falling") { l.vz = (l.vz ?? 0) - 2.2 * dt; l.pos[2] += l.vz * dt; l.rot += dt * 4; if (l.pos[2] <= 0 || R) { l.pos[2] = 0; l.state = "bench"; this.spider.burst([l.pos[0], l.pos[1], 0.01], 5); } }
  }
  /** Card (prompt 05): everything at rest after a stop: the spider on its mark, the arm parked, the motor, LEDs and dock still. */
  atRest() {
    if (!this.spider.atRest() || !this.arm.atRest() || this.leds.some((l) => l.state === "falling" || !l.lit.settled())) return false;
    return Math.abs(this.propV.x) < 0.02 && this.btn.settled() && this.dockGlow.settled();
  }
  /** Card (prompt 05): the centre pose at once (the still, the mount, a stop under reduced motion or off screen). */
  centre() {
    for (const l of this.leds) if (l.state === "falling") { l.pos[2] = 0; l.state = "bench"; }
    this.spider.centrePose();
    this.arm.park(this);
    this.celebrateT = -99; this.qc = null; this.motorT = -99; this.btnT = -99; this.charging = false;
    this.propV.set(0); this.propV.snap(); this.btn.set(0); this.btn.snap(); this.dockGlow.set(0.15); this.dockGlow.snap();
    for (const l of this.leds) { l.lit.set(l.state === "board" ? 1 : 0); l.lit.snap(); }
    const tip = this.arm.tip(), AJ = this.arm.joints();
    this.spider.dyn = ([[tip, 0.1], [AJ.W, 0.08]] as Array<[Vec3, number]>).filter(([q]) => q[2] < 0.42);
  }
  /** The machine nearest the spider that keyboard focus points the laser at (06, section 4). */
  focusPoi(): Poi {
    let best = POI.motor!, bd = 9;
    for (const k of ["motor", "board", "pad", "dock"]) { const P = POI[k]!; const d = d2(P.at, this.spider.p); if (d < bd) { bd = d; best = P; } }
    return best;
  }
}
