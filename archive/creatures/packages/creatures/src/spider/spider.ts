/*
  The robot spider, ported from experiments/creatures/worlds/spider/index.html (class Spider):
  a tetrapod gait with visible robotic joints, its day's work on the bench, and the
  interruptions (the e-stop, the dance, your laser). Unchanged except:
  - its random numbers come from its own seeded generator (the lab's prng(53));
  - blink rates come from `blink` (card mode slows the fast ones to 3 Hz, 06 section 6);
  - card mode only: a settle (touch sleep) finishes the task and takes no new one, and the
    "glyph" task (06 section 3): from the bench the turret turns up and scans a letter.
*/
import { Spring, clamp, lerp, v3, wrapAngle, type Vec2, type Vec3 } from "../engine/math";
import type { Lab, Led } from "./lab";
import { ARMB, BENCH, BOARD, BUTTON, DEG, DOCK, LEGDEF, MOTOR, OBST, PAD, POI, RIDE, SOCKETS, SS, STOP_AT, STOP_EYES, STOP_FACE, STOP_WALK, UP, d2, ease, ik2, rot, type Blink, type P2, type Poi } from "./world";

export type Axes = { f: Vec3; r: Vec3; u: Vec3; f0: Vec3; r0: Vec3 };
export type Leg = {
  k: number; s: number; name: string; g: number; foot: Vec3;
  step: { from: Vec3; to: Vec3; p: number; dur: number } | null;
  ov: Vec3 | null; ovLast?: Vec3; ovw: Spring;
};
export type Stand = { p: Vec2; face: number };
export type Task = {
  kind: string; t0: number; t1?: number; phase?: string;
  poi?: Poi; inspect?: string; after?: string; st?: Stand; stSock?: number; sock?: number;
  led?: Led; eager?: boolean; pounce?: number; pressed?: boolean; pt?: Vec3; hit?: boolean; to?: Vec2;
  // the glyph scan (card): the letter's point on the wall, its label and index
  at?: Vec3; name?: string; letter?: number;
};
/** A capsule of the spider's body for the arm's clearance test: two ends, a radius, the leg it belongs to. */
export type Cap = [Vec3, Vec3, number, string?];
export type Spark = { p: Vec3; v: Vec3; life: number };
/** What the spider is told each step. */
export type SpiderInput = {
  laser: Vec3 | null; laserSpeed: number; laserStill: number; target: (Poi & { key: string }) | null;
  threat?: boolean; circle?: number; tapSpider?: boolean; settling?: boolean;
  /** Card (prompt 05): stop motion. It walks to the bench centre and stands. */
  stop?: boolean;
};
type Pose = { zT: number; pitchT: number; rollT: number; palpT: number; pinchT: number; eyesT: number; look: Vec3 | null };

export class Spider {
  p: Vec2 = [DOCK.c[0], DOCK.c[1]];
  v: Vec2 = [0, 0];
  yaw = -0.35;
  t = 0;
  z = new Spring(0.06 * SS, 9, 0.8);
  pitch = new Spring(0, 8, 0.75);
  roll = new Spring(0, 8, 0.75);
  headYaw = new Spring(0, 7, 0.75);
  headPitch = new Spring(0, 7, 0.75);
  palp = new Spring(0, 9, 0.8);
  pinch = new Spring(1, 14, 0.7);
  eyes = new Spring(0, 6, 1);
  battery = 0.55;
  state = "BOOTING";
  task: Task = { kind: "boot", t0: 0 };
  idleUntil = 0;
  carry: Led | null = null;
  legs: Leg[] = [];
  angVel = 0;
  scan = 0;
  scanT: Poi | null = null;
  say = "";
  dance: { t0: number; dir: number } | null = null;
  estop: { t0: number } | null = null;
  bumpT = 0;
  lastScan: string | null = null;
  /** Card (prompt 05): the furthest |x| its centre may go and still be framed whole by the frame follow. */
  xMax = Infinity;
  sparks: Spark[] = [];
  palpTarget: Vec3 | null = null;
  dyn: Array<[P2, number]> = [];
  caps: Cap[] | null = null;
  /** Card: a build paused by the glyph scan. */
  paused: Task | null = null;
  constructor(private rand: () => number, private blink: Blink) {
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) this.legs.push({ k, s, name: (s > 0 ? "R" : "L") + (k + 1), g: (k + (s > 0 ? 0 : 1)) % 2, foot: [0, 0, 0], step: null, ov: null, ovw: new Spring(0, 10, 0.8) });
    this.home();
  }
  axes(): Axes {
    const f0: Vec3 = [Math.cos(this.yaw), Math.sin(this.yaw), 0], r0: Vec3 = [f0[1], -f0[0], 0];
    const f = rot(f0, r0, this.pitch.x), r = rot(r0, f, this.roll.x), u = v3.cross(r, f); return { f, r, u, f0, r0 };
  }
  center(): Vec3 { return [this.p[0], this.p[1], this.z.x]; }
  toW(l: readonly number[], A = this.axes(), c = this.center()): Vec3 { return v3.add(c, v3.add(v3.scale(A.r, l[0]! * SS), v3.add(v3.scale(A.f, l[1]! * SS), v3.scale(A.u, l[2]! * SS)))); }
  hipL(L: Leg): Vec3 { const a = LEGDEF[L.k]![0] * DEG; return [L.s * Math.sin(a) * 0.085, Math.cos(a) * 0.1 + 0.02, -0.005]; } // body units: toW scales them
  restFoot(L: Leg, p: P2 = this.p, yaw = this.yaw, spread = 1): Vec3 {
    const D = LEGDEF[L.k]!, a = D[1] * DEG, R = D[2] * spread, f = [Math.cos(yaw), Math.sin(yaw)] as const, r = [f[1], -f[0]] as const;
    const lx = L.s * Math.sin(a) * R, ly = Math.cos(a) * R + 0.02 * SS; let F: Vec2 = [p[0]! + r[0] * lx + f[0] * ly, p[1]! + r[1] * lx + f[1] * ly];
    for (const [c, rr] of OBST) { const m = rr + 0.06, o = [F[0] - c[0]!, F[1] - c[1]!] as const, ol = Math.hypot(o[0], o[1]); if (ol < m && ol > 1e-4) F = [c[0]! + (o[0] / ol) * m, c[1]! + (o[1] / ol) * m]; }
    return [clamp(F[0], -BENCH.x + 0.04, BENCH.x - 0.04), clamp(F[1], BENCH.yF + 0.04, BENCH.yB - 0.04), 0];
  }
  home() { for (const L of this.legs) { L.foot = this.restFoot(L); L.step = null; } }
  // ---- locomotion: steer toward a goal, keep clear of the machines, alternate tetrapod gait
  drive(dt: number, goalIn: P2, face: number | null, vmax: number, R: boolean, turnRate = 1.9, approach = 2.2) {
    // card: a goal past what the frame can follow is brought back inside it (it turns back at the edge of its territory)
    const xl = Math.min(BENCH.x - 0.32, this.xMax), goal: Vec2 = [clamp(goalIn[0]!, -xl, xl), goalIn[1]!];
    const dist = d2(goal, this.p), BODY = 0.25;
    if (R) { this.p = [goal[0]!, goal[1]!]; if (face != null) this.yaw = face; this.v = [0, 0]; this.home(); return true; }
    // steer for the goal, or around the first machine standing on the straight line to it
    let tgt: P2 = goal;
    for (const [c, r] of OBST.concat(this.dyn)) {
      const R0 = r + BODY; if (d2(goal, c) < R0) continue;
      const ax = goal[0]! - this.p[0], ay = goal[1]! - this.p[1], L2 = ax * ax + ay * ay || 1e-9, u = clamp(((c[0]! - this.p[0]) * ax + (c[1]! - this.p[1]) * ay) / L2, 0, 1);
      const qx = this.p[0] + ax * u, qy = this.p[1] + ay * u, dq = Math.hypot(qx - c[0]!, qy - c[1]!);
      if (dq < R0 && u > 0.02 && u < 0.98) {
        let nx = qx - c[0]!, ny = qy - c[1]!; if (Math.hypot(nx, ny) < 1e-3) { nx = -ay; ny = ax; }
        // go round on the side with room (the bench edge may close the other)
        const side = (s: number): Vec2 => { const k = (R0 + 0.05) / Math.hypot(nx, ny), w = [c[0]! + s * nx * k, c[1]! + s * ny * k] as const; return [clamp(w[0], -xl, xl), clamp(w[1], BENCH.yF + 0.42, BENCH.yB - 0.3)]; };
        const w1 = side(1), w2 = side(-1), room = (w: Vec2) => d2(w, c) - R0; tgt = room(w1) > -0.02 || room(w1) >= room(w2) ? w1 : w2; break;
      }
    }
    const d = [tgt[0]! - this.p[0], tgt[1]! - this.p[1]] as const, dl = Math.hypot(d[0], d[1]), sp0 = Math.min(vmax, dist * approach);
    let want: Vec2 = dist > 0.02 && dl > 1e-4 ? [(d[0] / dl) * sp0, (d[1] / dl) * sp0] : [0, 0];
    const sp = Math.hypot(want[0], want[1]), hdg = sp > 0.03 ? Math.atan2(want[1], want[0]) : face != null ? face : this.yaw, dy = wrapAngle(hdg - this.yaw);
    const turn = clamp(dy, -turnRate * dt, turnRate * dt); this.yaw += turn;
    const align = clamp(1 - Math.abs(dy) / 1.2, 0, 1); want = [want[0] * align, want[1] * align]; // turn first, then walk
    const k = 1 - Math.exp(-dt * 6); this.v = [lerp(this.v[0], want[0], k), lerp(this.v[1], want[1], k)];
    let np: Vec2 = [this.p[0] + this.v[0] * dt, this.p[1] + this.v[1] * dt];
    // and never through one
    for (const [c, r] of OBST.concat(this.dyn)) { const R0 = r + BODY - 0.04, o = [np[0] - c[0]!, np[1] - c[1]!] as const, ol = Math.hypot(o[0], o[1]); if (ol < R0 && ol > 1e-4) np = [c[0]! + (o[0] / ol) * R0, c[1]! + (o[1] / ol) * R0]; }
    this.p = [clamp(np[0], -xl, xl), clamp(np[1], BENCH.yF + 0.42, BENCH.yB - 0.3)];
    return dist < 0.03 && (face == null || Math.abs(wrapAngle(face - this.yaw)) < 0.12);
  }
  gait(dt: number, R: boolean) {
    if (R) { this.home(); return; }
    const lead = 0.22, pred: Vec2 = [this.p[0] + this.v[0] * lead, this.p[1] + this.v[1] * lead], spread = this.dance ? 1.05 : 1;
    const stepping = [0, 1].map((g) => this.legs.some((L) => L.g === g && L.step));
    for (const L of this.legs) {
      if (L.step) { L.step.p += dt / L.step.dur; if (L.step.p >= 1) { L.foot = L.step.to; L.step = null; if (this.task.kind !== "home" || this.task.phase !== "settle") this.z.v -= 0.08 * SS; } continue; }
      if (L.ovw.x > 0.05) continue;
      const tgt = this.restFoot(L, pred, this.yaw + this.angVel * lead, spread), err = d2(L.foot, tgt);
      // stopped on its mark, the legs settle: every foot steps home exactly, one group at a time
      const tight = this.task.kind === "home" && this.task.phase === "settle" ? 0.002 : 0.055 * SS;
      if (((err > tight && !stepping[1 - L.g]) || err > 0.16 * SS) && !this.estop) { L.step = { from: [L.foot[0], L.foot[1], L.foot[2]], to: tgt, p: 0, dur: clamp(0.2 + err * 0.5, 0.2, 0.32) }; stepping[L.g] = true; }
    }
  }
  // a stepping foot swings around the body (in angle and radius), not across it, and around the machines
  footNow(L: Leg): Vec3 {
    if (!L.step) return L.foot;
    const e = ease(Math.min(1, L.step.p)), p = this.p, A = L.step.from, B = L.step.to;
    const a0 = Math.atan2(A[1] - p[1], A[0] - p[0]), a1 = Math.atan2(B[1] - p[1], B[0] - p[0]), r0 = d2(A, p), r1 = d2(B, p), a = a0 + wrapAngle(a1 - a0) * e, r = lerp(r0, r1, e);
    let F: Vec2 = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r];
    for (const [c, rr] of OBST) { const m = rr + 0.06, o = [F[0] - c[0]!, F[1] - c[1]!] as const, ol = Math.hypot(o[0], o[1]); if (ol < m && ol > 1e-4) F = [c[0]! + (o[0] / ol) * m, c[1]! + (o[1] / ol) * m]; }
    return [clamp(F[0], -BENCH.x + 0.04, BENCH.x - 0.04), clamp(F[1], BENCH.yF + 0.04, BENCH.yB - 0.04), 0.06 * SS * Math.sin(Math.PI * e)];
  }
  /** Joints of one leg in the world: hip, knee, ankle, foot. */
  legJoints(L: Leg, A: Axes, c: Vec3): [Vec3, Vec3, Vec3, Vec3] {
    const D = LEGDEF[L.k]!, H = this.toW(this.hipL(L), A, c); let F = this.footNow(L);
    const ov = L.ov || L.ovLast; if (L.ovw.x > 0.001 && ov) F = v3.lerp(F, ov, clamp(L.ovw.x, 0, 1));
    let out: Vec3 = [F[0] - H[0], F[1] - H[1], 0]; const ol = Math.hypot(out[0], out[1]) || 1; out = [out[0] / ol, out[1] / ol, 0];
    let An = v3.add(F, v3.add(v3.scale(UP, D[5] * 0.92), v3.scale(out, D[5] * 0.32)));
    // never draw an overstretched leg: a foot left too far behind is pulled in to the leg's reach
    const reach = (D[3] + D[4]) * 0.97, hv = v3.sub(An, H), hl = v3.len(hv);
    if (hl > reach) { const fix = v3.scale(hv, reach / hl - 1); An = v3.add(An, fix); F = v3.add(F, fix); F[2] = Math.max(0, F[2]); }
    const [K, A2] = ik2(H, An, D[3], D[4], v3.norm(v3.add(UP, v3.scale(out, 0.35))));
    return [H, K, A2, F];
  }
  private front(right: boolean) { return this.legs.find((L) => L.k === 0 && (right ? L.s > 0 : true))!; }

  // ---- the day's work
  update(dt: number, inp: SpiderInput, lab: Lab, R: boolean) {
    const t = (this.t += dt), prevYaw = this.yaw; this.say = "";
    for (const L of this.legs) L.ov = null;
    let zT = RIDE, pitchT = 0, rollT = 0, palpT = 0, pinchT = 1, eyesT = 1, look: Vec3 | null = null, vmax = 0.34;
    // the battery drains with work and charges on the dock
    this.battery = clamp(this.battery - dt * (0.0035 + 0.006 * Math.hypot(this.v[0], this.v[1])), 0, 1);
    // ---- interruptions: emergency stop, the dance, your laser
    // ---- stop (card, prompt 05): drop everything and walk to the bench centre; play again: back to work from there
    if (inp.stop) { if (this.task.kind !== "home") { this.interrupt(lab, true); this.estop = null; this.dance = null; this.task = { kind: "home", t0: t, phase: "go" }; } }
    else if (this.task.kind === "home") { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.3; }
    if (inp.threat && !R && !this.estop && this.task.kind !== "boot") { this.interrupt(lab); this.estop = { t0: t }; this.dance = null; }
    if (inp.circle && !R && !this.estop && !this.dance && this.task.kind !== "boot") { this.interrupt(lab); this.dance = { t0: t, dir: inp.circle }; }
    if (inp.tapSpider && !R && !this.estop && !this.dance && this.task.kind !== "boot" && this.task.kind !== "wave") { this.interrupt(lab); this.task = { kind: "wave", t0: t }; }
    if (this.estop) {
      const k = t - this.estop.t0;
      this.state = k < 1.5 ? "E-STOP" : "REBOOTING"; this.v = [0, 0];
      if (k < 1.5) {
        zT = 0.055 * SS; eyesT = 0;
        for (const L of this.legs) { L.step = null; const a = LEGDEF[L.k]![0] * DEG, q = this.toW([L.s * 0.52 * Math.sin(a), Math.cos(a) * 0.46 + 0.02, 0]); L.ov = [q[0], q[1], 0.01]; L.ovw.set(1, 18, 0.7); }
      } else {
        const b = (k - 1.5) / 1.4; eyesT = b < 1 ? (Math.floor(b * this.blink.reboot) % 2 ? 0.2 : 0.9) * Math.min(1, b * 2) : 1; zT = b < 0.5 ? 0.06 * SS : RIDE;
        for (const L of this.legs) L.ovw.set(0, 6, 0.9);
      }
      if (k > 2.9) { this.estop = null; this.idleUntil = t + 0.4; this.task = { kind: "idle", t0: t }; }
      return this.finish(dt, { zT, pitchT, rollT, palpT, pinchT, eyesT, look }, lab, R, prevYaw);
    }
    if (this.dance) {
      const k = t - this.dance.t0; this.state = "DANCING"; this.v = [0, 0];
      this.yaw += this.dance.dir * dt * 3.2 * Math.sin(Math.PI * clamp(k / 3, 0, 1)); zT = RIDE + 0.03 * SS * Math.sin(t * 14);
      rollT = 0.12 * Math.sin(t * 7); const up = this.legs.filter((L) => L.k === 0)[Math.floor(t * 3) % 2]!;
      up.ov = this.toW([up.s * 0.2, 0.26, 0.12 + 0.04 * Math.sin(t * 12)]); up.ovw.set(1, 12, 0.7);
      for (const L of this.legs) if (L !== up) L.ovw.set(0, 10, 0.8);
      if (k > 3.2 || R) { this.dance = null; for (const L of this.legs) L.ovw.set(0); this.idleUntil = t + 0.5; this.task = { kind: "idle", t0: t }; }
      return this.finish(dt, { zT, pitchT, rollT, palpT, pinchT, eyesT: 1, look }, lab, R, prevYaw);
    }
    // the laser pointer: chase a moving dot; point and hold at something and it goes to scan it
    const L0 = inp.laser;
    if (L0 && !R && this.task.kind !== "boot" && this.task.kind !== "charge") {
      if (inp.laserStill > 0.8 && inp.target && (!this.task.inspect || this.task.inspect !== inp.target.key) && !this.carry) {
        this.interrupt(lab); this.task = { kind: "scan", poi: inp.target, inspect: inp.target.key, t0: t, phase: "go" };
      } else if (inp.laserStill < 0.8 && inp.laserSpeed > 60 && this.task.kind !== "chase" && !this.carry && this.task.kind !== "scan" && this.task.kind !== "wave" && this.task.kind !== "celebrate") {
        this.interrupt(lab); this.task = { kind: "chase", t0: t, pounce: -9 };
      }
    }
    // no dot, or a dot held still for a while: it loses interest and goes back to work
    if (this.task.kind === "chase" && (!L0 || inp.laserStill > 2.5)) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.6; }
    // a part you dropped: if the arm is not already on its way to it, the spider goes for it straight away
    {
      const drop = lab.leds.find((l) => l.state === "bench" && l.dropped && !l.claimed), k = this.task.kind;
      if (drop && !R && !this.carry && !this.estop && !this.dance && ["idle", "wander", "scan", "motor", "charge"].includes(k) && !(k === "charge" && this.battery < 0.15) && !(k === "scan" && this.task.inspect)) {
        this.interrupt(lab); drop.claimed = true; this.task = { kind: "build", led: drop, phase: "go", t0: t, eager: true };
      }
    }
    if (this.task.eager) vmax = 0.5;
    // ---- tasks
    const T = this.task;
    if (T.kind === "boot") {
      const k = t - T.t0; this.state = "BOOTING"; eyesT = k < 1.2 ? (Math.floor(k * this.blink.boot) % 2 ? 0.15 : 0.8) : 1; zT = k < 1.4 ? 0.06 * SS : RIDE;
      if (k > 2.2 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.3; }
    } else if (T.kind === "idle") {
      this.state = "IDLE"; look = lab.interesting(); this.drive(dt, this.p, null, 0, R);
      // a settle (touch sleep) takes no new task: it stands
      if (t > this.idleUntil + (R ? 5 : 0) && !inp.settling) this.task = this.nextTask(lab);
    } else if (T.kind === "wave") {
      const k = t - T.t0; this.state = "HELLO"; this.drive(dt, this.p, null, 0, R); eyesT = Math.floor(k * 6) % 2 ? 1 : 0.5; rollT = -0.08;
      const leg = this.front(true); leg.ov = this.toW([0.2 + 0.05 * Math.sin(k * 14), 0.26, 0.17]); leg.ovw.set(1, 12, 0.7);
      if (k > 1.6 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.4; }
    } else if (T.kind === "chase" && L0) {
      this.state = "CHASING"; vmax = 0.62; look = L0;
      const dd = d2(L0, this.p), face = Math.atan2(L0[1] - this.p[1], L0[0] - this.p[0]);
      const pk = t - (T.pounce ?? -9);
      if (pk < 0.7) {
        this.state = "POUNCING"; const e = pk / 0.7; pitchT = e < 0.4 ? -0.35 : 0.18; zT = e < 0.4 ? RIDE + 0.05 * SS : 0.09 * SS;
        for (const L of this.legs.filter((L) => L.k === 0)) { L.ov = e < 0.45 ? this.toW([L.s * 0.12, 0.3, 0.16]) : [clamp(L0[0] + L.s * 0.04 * Math.cos(this.yaw), this.p[0] - 0.45, this.p[0] + 0.45), clamp(L0[1] - L.s * 0.04 * Math.sin(this.yaw), this.p[1] - 0.45, this.p[1] + 0.45), 0.01]; L.ovw.set(1, 16, 0.6); }
        this.drive(dt, this.p, face, 0, R);
      } else {
        for (const L of this.legs) L.ovw.set(0, 9, 0.8);
        this.drive(dt, [L0[0] - Math.cos(face) * 0.2 * SS, L0[1] - Math.sin(face) * 0.2 * SS], face, vmax, R);
        if (dd < 0.3 * SS && inp.laserSpeed < 500 && pk > 1.6) T.pounce = t;
      }
    } else if (T.kind === "scan" && T.poi) {
      const P = T.poi, face = Math.atan2(P.at[1] - this.p[1], P.at[0] - this.p[0]); look = P.at;
      if (T.phase === "go") {
        this.state = "WALKING"; if (!T.st) T.st = lab.standNear(P.at, P.r + 0.2 * SS, Math.atan2(this.p[1] - P.at[1], this.p[0] - P.at[0]));
        if (this.drive(dt, T.st.p, T.st.face, vmax, R)) { T.phase = "scan"; T.t1 = t; }
        if (t - T.t0 > 9) { T.phase = "scan"; T.t1 = t; }
      } else {
        const t1 = T.t1 ?? t; this.state = "SCANNING"; this.say = P.name; this.drive(dt, this.p, face, 0, R); this.scanT = P; this.scan = (t - t1) / 1.9; pitchT = -0.06;
        if (t - t1 > 1.9) { this.scanT = null; this.scan = 0; this.task = { kind: "idle", t0: t, after: T.inspect }; this.idleUntil = t + 0.5; }
      }
    } else if (T.kind === "home") {
      // stop: walk to the mark briskly, then ease exactly onto it and let the legs settle
      this.state = "STOPPING"; eyesT = STOP_EYES;
      if (T.phase === "go") { const near = d2(this.p, STOP_AT) < 0.25 && Math.abs(wrapAngle(STOP_FACE - this.yaw)) < 1.2;
        if (this.drive(dt, STOP_AT, STOP_FACE, STOP_WALK.speed, R, STOP_WALK.turn, 6) || near || R) { T.phase = "settle"; } }
      else {
        // eased, but never faster than the prototype ever walks (0.62) or turns (3.2 rad/s, the dance)
        const k = 1 - Math.exp(-12 * dt), dyaw = wrapAngle(STOP_FACE - this.yaw), dx = STOP_AT[0] - this.p[0], dy = STOP_AT[1] - this.p[1], dl = Math.hypot(dx, dy);
        const mv = Math.min(dl * k, STOP_WALK.speed * dt), np: Vec2 = dl > 1e-9 ? [this.p[0] + (dx / dl) * mv, this.p[1] + (dy / dl) * mv] : [this.p[0], this.p[1]];
        this.v = dt > 0 ? [(np[0] - this.p[0]) / dt, (np[1] - this.p[1]) / dt] : [0, 0]; this.p = np; this.yaw += clamp(dyaw * k, -STOP_WALK.turn * dt, STOP_WALK.turn * dt);
        if ((d2(this.p, STOP_AT) < 1e-3 && Math.abs(dyaw) < 1e-3) || R) { this.p = [STOP_AT[0], STOP_AT[1]]; this.yaw = STOP_FACE; this.v = [0, 0]; }
      }
    } else if (T.kind === "glyph" && T.at) {
      // card only: from the bench the turret turns up toward a letter of the name and scans it
      const face = Math.atan2(T.at[1] - this.p[1], T.at[0] - this.p[0]); look = T.at; this.state = "SCANNING"; pitchT = 0.12;
      this.drive(dt, this.p, face, 0, R);
      if (T.phase === "turn") { if (Math.abs(wrapAngle(face - this.yaw)) < 0.25 || t - T.t0 > 0.8) { T.phase = "scan"; T.t1 = t; } }
      else {
        const t1 = T.t1 ?? t; this.say = T.name ?? ""; this.scan = (t - t1) / 1.6;
        if (t - t1 > 1.6) this.endGlyph(lab);
      }
    } else if (T.kind === "build" && T.led) {
      const led = T.led;
      if (T.phase === "go") {
        this.state = "FETCHING"; look = led.pos; const face = Math.atan2(led.pos[1] - this.p[1], led.pos[0] - this.p[0]);
        const tip = lab.arm.tip(), armBusy = d2(tip, led.pos) < 0.28 && tip[2] < 0.36;
        if ((led.state !== "bench" && led.state !== "pad") || led.claimed === "arm") { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.3; if (led.claimed !== "arm") led.claimed = false; }
        else if (armBusy) { this.state = "WAITING"; look = lab.arm.tip(); this.drive(dt, this.p, face, 0, R); }
        else { if (!T.st) T.st = lab.standNear(led.pos, 0.2 * SS, face + Math.PI); if (this.drive(dt, T.st.p, T.st.face, vmax, R) || t - T.t0 > 12) { T.phase = "pick"; T.t1 = t; } }
      } else if (T.phase === "pick") {
        this.state = "PICKING UP"; look = led.pos; this.drive(dt, this.p, null, 0, R); const k = (t - (T.t1 ?? t)) / 0.9; zT = 0.1 * SS; pitchT = -0.22; palpT = 1; pinchT = k < 0.55 ? 1 : 0; this.palpTarget = led.pos;
        if (k > 0.55 && (led.state === "bench" || led.state === "pad")) { led.state = "held"; this.carry = led; }
        if (k >= 1 || R) { if (led.state !== "held") { led.state = "held"; this.carry = led; } T.phase = "carry"; T.t0 = t; T.sock = lab.freeSocket(); led.dropped = false; }
      } else if (T.phase === "carry") {
        const sock = T.sock ?? -1, S: Vec3 = sock >= 0 ? SOCKETS[sock]! : [PAD[0], PAD[1], 0], face = Math.atan2(S[1] - this.p[1], S[0] - this.p[0]); this.state = "CARRYING"; look = S; pinchT = 0; void face;
        if (sock >= 0 && lab.board[sock]) T.sock = lab.freeSocket(); // taken meanwhile: another socket, or the hand-off pad if the row is full
        else { if (!T.st || T.stSock !== sock) { T.st = lab.standNear(S, 0.23 * SS, Math.PI / 2); T.stSock = sock; } if (this.drive(dt, T.st.p, T.st.face, vmax * 0.85, R) || t - T.t0 > 12) { T.phase = "place"; T.t1 = t; } }
      } else if (T.phase === "place") {
        const sock = T.sock ?? -1, S: Vec3 = sock >= 0 ? SOCKETS[sock]! : [PAD[0], PAD[1], -0.025]; this.state = "PLACING"; look = S; this.drive(dt, this.p, T.st ? T.st.face : -Math.PI / 2, 0, R); const k = (t - (T.t1 ?? t)) / 1.0;
        zT = 0.11 * SS; pitchT = -0.2; palpT = 1; pinchT = k < 0.6 ? 0 : 1; this.palpTarget = [S[0], S[1], S[2] + 0.025];
        if ((k > 0.6 || R) && this.carry) { if (sock >= 0) { lab.plug(this.carry, sock); lab.inspect.push(sock); } else { const c = this.carry; c.state = "pad"; c.pos = [PAD[0], PAD[1], 0]; c.claimed = false; c.dropped = false; } this.carry = null; }
        if (k >= 1 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.35; }
      }
    } else if (T.kind === "motor") {
      const B: Vec3 = [BUTTON[0], BUTTON[1], 0.04];
      if (T.phase === "go") {
        this.state = "WALKING"; look = B;
        if (((T.st || (T.st = lab.standNear(B, 0.24 * SS, Math.PI))) && this.drive(dt, T.st.p, T.st.face, vmax, R)) || t - T.t0 > 10) { T.phase = "press"; T.t1 = t; }
      } else {
        const k = t - (T.t1 ?? t); this.drive(dt, this.p, T.st ? T.st.face : 0.05, 0, R); look = k < 0.8 ? B : [MOTOR.c[0], MOTOR.c[1], 0.17]; this.state = k < 0.8 ? "PRESSING" : "WATCHING";
        const leg = this.front(true);
        if (k < 0.8) { leg.ov = k < 0.35 ? v3.add(B, [0, 0, 0.12]) : v3.add(B, [0, 0, 0.012 + 0.04 * (k > 0.6 ? 1 : 0)]); leg.ovw.set(1, 14, 0.7); if (k > 0.45 && !T.pressed) { T.pressed = true; lab.pressButton(); } }
        else leg.ovw.set(0, 8, 0.8);
        pitchT = k > 0.8 ? 0.12 : 0; rollT = k > 1 ? 0.05 * Math.sin(t * 5) : 0;
        if (k > 4.2 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.4; }
      }
    } else if (T.kind === "charge") {
      const C = DOCK.c;
      if (T.phase === "go") { this.state = "TO DOCK"; look = [C[0], C[1], 0]; if (this.drive(dt, C, -0.35, vmax, R) || t - T.t0 > 14) { T.phase = "charge"; T.t1 = t; } }
      else {
        this.state = "CHARGING"; this.drive(dt, this.p, -0.35, 0, R); zT = 0.075 * SS; eyesT = 0.45; this.battery = Math.min(1, this.battery + dt * 0.16); lab.charging = true;
        if (this.battery >= 0.995 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.5; }
      }
    } else if (T.kind === "bump") {
      const arm = lab.arm;
      if (T.phase === "go") {
        this.state = "WALKING"; if (!T.st) T.st = lab.standNear(ARMB.c, 0.62, Math.atan2(this.p[1] - ARMB.c[1], this.p[0] - ARMB.c[0])); const st = T.st.p, face = T.st.face; look = [ARMB.c[0], ARMB.c[1], 0.3];
        if (this.drive(dt, st, face, vmax, R) || t - T.t0 > 10) { T.phase = "bump"; T.t1 = t; T.pt = this.toW([0.06, 0.27, 0.12]); arm.bump(T.pt); }
      } else if (T.pt) {
        const k = t - (T.t1 ?? t); this.state = "FIST BUMP"; this.drive(dt, this.p, null, 0, R); look = T.pt;
        const leg = this.front(true); leg.ov = k < 1.2 ? v3.lerp(this.toW([0.12, 0.24, 0.0]), T.pt, clamp((k - 0.4) / 0.6, 0, 1)) : this.toW([0.12, 0.24, 0.05]); leg.ovw.set(k < 1.8 ? 1 : 0, 10, 0.8);
        if (k > 1.05 && !T.hit) { T.hit = true; this.burst(T.pt, 14); }
        if (k > 2.4 || R) { arm.release(); leg.ovw.set(0); this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.5; }
      }
    } else if (T.kind === "wander" && T.to) {
      this.state = "PATROLLING"; look = [T.to[0], T.to[1], 0]; if (this.drive(dt, T.to, null, vmax * 0.8, R) || t - T.t0 > 7) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.4 + this.rand() * 0.6; }
    } else if (T.kind === "celebrate") {
      this.state = "CELEBRATING"; this.drive(dt, this.p, null, 0, R); look = [BOARD.c[0], BOARD.c[1], 0.05]; zT = RIDE + 0.025 * SS * Math.abs(Math.sin(t * 9)); rollT = 0.08 * Math.sin(t * 9);
      if (t - T.t0 > 2.4 || R) { this.task = { kind: "idle", t0: t }; this.idleUntil = t + 0.3; }
    }
    if (L0 && this.task.kind !== "chase" && !look) look = L0;
    return this.finish(dt, { zT, pitchT, rollT, palpT, pinchT, eyesT, look }, lab, R, prevYaw);
  }
  private finish(dt: number, { zT, pitchT, rollT, palpT, pinchT, eyesT, look }: Pose, lab: Lab, R: boolean, prevYaw: number) {
    void lab;
    for (const L of this.legs) { if (L.ov) L.ovLast = L.ov; else if (!this.estop) L.ovw.set(0, 9, 0.8); }
    this.angVel = dt > 0 ? wrapAngle(this.yaw - prevYaw) / Math.max(dt, 1e-3) : this.angVel;
    const bob = R || this.task.kind === "home" ? 0 : 0.006 * SS * Math.sin(this.t * 2.1);
    this.z.set(zT + bob); this.pitch.set(pitchT); this.roll.set(rollT); this.palp.set(palpT); this.pinch.set(pinchT); this.eyes.set(eyesT);
    this.aim(look);
    for (const s of [this.z, this.pitch, this.roll, this.palp, this.pinch, this.eyes, this.headYaw, this.headPitch, ...this.legs.map((L) => L.ovw)]) if (R) s.snap(); else s.step(dt);
    this.gait(dt, R);
    this.capsules();
    if (this.carry) this.carry.pos = this.gripPoint();
    for (const s of this.sparks) { s.life += dt; s.v[2] -= 1.6 * dt; s.p = v3.add(s.p, v3.scale(s.v, dt)); if (s.p[2] < 0.003) { s.p[2] = 0.003; s.v = [s.v[0] * 0.4, s.v[1] * 0.4, -s.v[2] * 0.3]; } }
    this.sparks = this.sparks.filter((s) => s.life < 0.9 && !R);
  }
  /** The sensor turret turns toward what it is looking at. */
  aim(look: Vec3 | null) {
    let hy = 0, hp = 0;
    if (look) { const c = this.center(), d = v3.sub(look, c); hy = clamp(wrapAngle(Math.atan2(d[1], d[0]) - this.yaw), -0.7, 0.7); hp = clamp(Math.atan2(d[2], Math.hypot(d[0], d[1])) * 0.8, -0.5, 0.35); }
    else if (this.task.kind !== "home") hy = 0.35 * Math.sin(this.t * 0.6) * Math.sin(this.t * 0.23);
    this.headYaw.set(hy); this.headPitch.set(hp);
  }
  /** Reduced motion in a card (06, section 5): one pose, without advancing time. The turret turns to `look` at once. */
  pose(look: Vec3 | null) {
    this.aim(look);
    this.headYaw.snap(); this.headPitch.snap();
    this.capsules();
  }
  /** The body as capsules, for the arm's clearance test and the text footprint. */
  private capsules() {
    const A = this.axes(), c = this.center(), back = this.toW([0, -0.155, 0.028], A, c), head = this.headPos(A, c);
    const caps: Cap[] = [[c, c, 0.12 * SS], [back, back, 0.085 * SS], [head, head, 0.05 * SS]];
    for (const L of this.legs) { const [H, K, An, F] = this.legJoints(L, A, c); caps.push([H, K, 0.022 * SS, L.name], [K, An, 0.018 * SS, L.name], [An, F, 0.01 * SS, L.name]); }
    this.caps = caps;
  }
  interrupt(lab: Lab, fall = false) {
    if (this.paused) { const P = this.paused; this.paused = null; if (P.led && P.led.state !== "held" && P.led.claimed === true) P.led.claimed = false; }
    const T = this.task;
    if (T.kind === "build" && T.led && (T.led.state === "bench" || T.led.state === "pad") && T.led.claimed !== "arm") T.led.claimed = false;
    if (T.kind === "bump") lab.arm.release();
    this.dropCarry(fall); this.scanT = null; this.scan = 0;
  }
  burst(p: Vec3, n: number) {
    for (let i = 0; i < n; i++) { const a = this.rand() * 6.28, e = this.rand() * 1.2; this.sparks.push({ p: [p[0], p[1], p[2]], v: [Math.cos(a) * Math.cos(e) * 0.7, Math.sin(a) * Math.cos(e) * 0.7, Math.sin(e) * 0.8 + 0.2], life: this.rand() * 0.2 }); }
  }
  /** Lets go of what it carries: onto the bench at once, or (`fall`, the stop) dropped so it falls the last few centimetres. */
  dropCarry(fall = false) {
    if (!this.carry) return;
    const c = this.carry; c.claimed = false; this.carry = null;
    if (fall && c.pos[2] > 0.002) { c.state = "falling"; c.vz = 0; c.dropped = false; } else { c.state = "bench"; c.pos = [c.pos[0], c.pos[1], 0]; }
  }
  /** Card (prompt 05): standing still on its mark, every part at rest. */
  atRest() {
    const T = this.task;
    if (T.kind !== "home" || T.phase !== "settle" || this.p[0] !== STOP_AT[0] || this.p[1] !== STOP_AT[1] || this.yaw !== STOP_FACE || this.sparks.length) return false;
    if (this.legs.some((L) => L.step || L.ovw.x > 2e-3 || d2(L.foot, this.restFoot(L)) > 4e-3)) return false;
    return [this.z, this.pitch, this.roll, this.palp, this.pinch, this.eyes, this.headYaw, this.headPitch, ...this.legs.map((L) => L.ovw)].every((s) => s.settled(2e-3));
  }
  /** Card (prompt 05): the centre pose, exactly (the still, the mount and the stopped state). */
  centrePose() {
    this.dropCarry(); this.estop = null; this.dance = null; this.scanT = null; this.scan = 0; this.sparks = []; this.palpTarget = null; this.paused = null;
    this.p = [STOP_AT[0], STOP_AT[1]]; this.yaw = STOP_FACE; this.v = [0, 0]; this.angVel = 0;
    this.task = { kind: "home", t0: this.t, phase: "settle" }; this.state = "STOPPING";
    this.z.set(RIDE); this.pitch.set(0); this.roll.set(0); this.palp.set(0); this.pinch.set(1); this.eyes.set(STOP_EYES); this.headYaw.set(0); this.headPitch.set(0);
    for (const L of this.legs) { L.ov = null; L.ovLast = undefined; L.ovw.set(0); }
    for (const s of [this.z, this.pitch, this.roll, this.palp, this.pinch, this.eyes, this.headYaw, this.headPitch, ...this.legs.map((L) => L.ovw)]) s.snap();
    this.home();
    this.capsules();
  }
  nextTask(lab: Lab): Task {
    const t = this.t;
    if (this.battery < 0.25) return { kind: "charge", phase: "go", t0: t };
    const led = lab.freeLed(this.p), sock = lab.freeSocket(), opts: Array<[number, () => Task]> = [];
    if (led && sock >= 0) opts.push([0.8, () => { led.claimed = true; return { kind: "build", led, phase: "go", t0: t }; }]);
    opts.push([0.12, () => { const keys = Object.keys(POI).filter((k) => k !== this.lastScan), k = keys[Math.floor(this.rand() * keys.length)]!; this.lastScan = k; return { kind: "scan", poi: { ...POI[k]!, key: k }, phase: "go", t0: t }; }]);
    if (lab.motorIdle()) opts.push([0.1, () => ({ kind: "motor", phase: "go", t0: t })]);
    if (lab.arm.free() && t - this.bumpT > 18) opts.push([0.1, () => { this.bumpT = t; return { kind: "bump", phase: "go", t0: t }; }]);
    opts.push([0.08, () => ({ kind: "wander", to: lab.standNear([lerp(-0.8, 0.6, this.rand()), lerp(-0.1, 0.1, this.rand())], 0.01, this.rand() * 6.28).p, t0: t })]);
    if (this.battery < 0.4) opts.push([0.08, () => ({ kind: "charge", phase: "go", t0: t })]);
    let s = opts.reduce((a, o) => a + o[0], 0) * this.rand();
    for (const o of opts) { s -= o[0]; if (s <= 0) return o[1](); }
    return opts[0]![1]();
  }
  /** Card: the glyph wink may start now (not in the middle of a grip, a charge or the machines' play). */
  canGlyph() {
    const T = this.task, k = T.kind;
    if (this.estop || this.dance || ["boot", "charge", "celebrate", "wave", "bump", "glyph"].includes(k)) return false;
    return k !== "build" ? !this.carry : T.phase === "go" || T.phase === "carry";
  }
  /** Card: the glyph scan. A build in progress is paused (a carried LED stays in the grip) and resumes after it. */
  startGlyph(lab: Lab, at: Vec3, name: string, letter: number) {
    if (this.task.kind === "build") this.paused = this.task;
    else this.interrupt(lab);
    this.task = { kind: "glyph", t0: this.t, phase: "turn", at, name, letter };
  }
  /** After the glyph scan: back to the paused build (its clocks moved on by the scan's length), or idle. */
  endGlyph(lab: Lab) {
    const P = this.paused, dt = this.t - this.task.t0; this.paused = null; this.scan = 0;
    if (P && P.led && (P.led.state === "held" ? this.carry === P.led : P.led.state === "bench" || P.led.state === "pad")) { P.t0 += dt; if (P.t1 != null) P.t1 += dt; this.task = P; }
    else { if (P && this.carry) this.dropCarry(); else if (P?.led && P.led.claimed === true) P.led.claimed = false; this.task = { kind: "idle", t0: this.t }; this.idleUntil = this.t + 0.5; }
    void lab;
  }
  // where the two gripper palps meet, under the front of the body
  palpJoints(A: Axes, c: Vec3): Array<[Vec3, Vec3, Vec3]> {
    const out: Array<[Vec3, Vec3, Vec3]> = [], reach = this.palp.x, tgt = this.palpTarget || this.toW([0, 0.2, -0.12], A, c);
    for (const s of [1, -1]) {
      const base = this.toW([s * 0.032, 0.13, -0.03], A, c), rest = this.toW([s * 0.028, 0.2, -0.07], A, c);
      const T = v3.lerp(rest, v3.add(tgt, v3.scale(A.r, s * (0.012 + 0.016 * this.pinch.x) * SS)), reach);
      const [K, E] = ik2(base, T, 0.07 * SS, 0.075 * SS, v3.norm(v3.add(A.u, v3.scale(A.f, 0.3)))); out.push([base, K, E]);
    }
    return out;
  }
  gripPoint(): Vec3 { const A = this.axes(), c = this.center(), [a, b] = this.palpJoints(A, c); const m = v3.lerp(a![2], b![2], 0.5); return [m[0], m[1], m[2] - 0.012 * SS]; }
  headPos(A = this.axes(), c = this.center()) { return this.toW([0, 0.155, 0.02], A, c); }
}
