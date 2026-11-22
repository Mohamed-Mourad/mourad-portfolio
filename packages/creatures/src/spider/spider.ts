/*
  The spider, ported from experiments/creatures/spider/index.html (class Spider). Unchanged
  except: the prototype's wall clock (now()) is the creature's sim clock, repairs can be held off
  (card mode: only while awake), and abandon() (card mode rest: walk back to the hub).
*/
import { DEG, M4, Spring, clamp, lerp, smooth, v3, wrapAngle, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import { BREAKABLE, type Clock, type Web, type WebSim } from "./web";

// legs: walking angle from forward, walking reach, resting angle, resting reach, femur, tibia
export const SC = 2.2, LK = 1.12; // drawn larger than life so it carries the plate
export const LEGDEF = [[40, 0.31, 26, 0.33, 0.19, 0.25], [76, 0.28, 50, 0.30, 0.17, 0.23], [116, 0.2, 128, 0.21, 0.13, 0.17], [150, 0.29, 158, 0.32, 0.17, 0.23]] as const;
const FOOTHOLD = new Set(["radius", "hub", "spiral", "stab", "frame"]);
const WEIGHT = [0, -9, -16]; // what each planted foot pulls on its thread: toward the spider, and down

export type Att = { si: number; t: number; p: Vec3 | null };
export type Leg = { side: number; k: number; group: number; att: Att | null; free: Vec3 | null; step: { from: Vec3; to: Att; p: number; dur: number } | null };
type Walk = { kind: "walk"; a: Vec2; b: Vec2; speed: number; state: string; lay: [number, number] | null; s?: number };
type Turn = { kind: "turn"; dir: number; state: string };
type Wait = { kind: "wait"; dur: number; state: string; probe: boolean; dir: number; t?: number };
type Dissolve = { kind: "dissolve"; dur: number; state: string; list: number[]; t?: number };
type Step = Walk | Turn | Wait | Dissolve;
type Task = { i: number; steps: Step[]; repair?: boolean };

export class Spider {
  web: Web;
  sim: WebSim;
  private clock: Clock;
  private rand: () => number;
  pos: Vec2;
  speed = 0;
  t = 0;
  state = "RESTING";
  gate = 1;
  laying = -1;
  head = { x: -Math.PI / 2, target: -Math.PI / 2 };
  pose = new Spring(1, 3, 1);
  tuck = new Spring(0, 4, 1);
  lift = new Spring(0, 7, 0.85);
  drop = new Spring(0, 2.4, 0.55);
  wd: Vec3 = [0, 0, 0];
  wv: Vec3 = [0, 0, 0]; // body sway: follows the threads under its feet through a soft spring
  task: Task | null = null;
  interest = 0;
  alertUntil = 0;
  alertDir = -Math.PI / 2;
  liftUntil = 0;
  flex: { t0: number; y: number; f: number } | null = null;
  lastFlexEnd = -9;
  dropS: { phase: "fall" | "climb"; t0: number; zt: number } | null = null;
  onWeb = true;
  probe = false;
  rebuild: { total: number } | null = null;
  legs: Leg[] = [];

  constructor(web: Web, sim: WebSim, clock: Clock, rand: () => number) {
    this.web = web; this.sim = sim; this.clock = clock; this.rand = rand; const H = web.H;
    this.pos = [H[0], H[1]];
    for (const side of [-1, 1]) for (let k = 0; k < 4; k++) this.legs.push({ side, k, group: (k + (side > 0 ? 1 : 0)) % 2, att: null, free: null, step: null });
    this.plant();
  }
  get busy() { return !!(this.task || this.flex || this.dropS); }
  axes() { const h = this.head.x, f: Vec3 = [Math.cos(h), 0, Math.sin(h)]; return { f, r: [f[2], 0, -f[0]] as Vec3, dz: [0, -1, 0] as Vec3 }; }
  plane(): Vec3 { return [this.pos[0], 0, this.pos[1]]; }
  plant() { const ax = this.axes(), c = this.plane(); for (const L of this.legs) { L.att = this.snap(this.footTarget(L, ax, c)); L.step = null; } }

  // nearest point on a live thread: feet hold silk, not air
  snap(D: readonly number[], avoid = -1, range = 0.24): Att {
    let best: Att | null = null, bd = range; const { segs, nodes } = this.web;
    for (let si = 0; si < segs.length; si++) {
      const s = segs[si]!; if (si === avoid || !FOOTHOLD.has(s.type) || s.built < 1 || s.fade > 0) continue;
      const A = nodes[s.a]!, B = nodes[s.b]!, ex = B.x - A.x, ez = B.z - A.z, t = clamp(((D[0]! - A.x) * ex + (D[2]! - A.z) * ez) / (ex * ex + ez * ez || 1), 0, 1);
      const d = Math.hypot(A.x + ex * t - D[0]!, A.z + ez * t - D[2]!); if (d < bd) { bd = d; best = { si, t, p: null }; }
    }
    if (!best && range < 0.5) return this.snap(D, avoid, 0.6); // nothing close: reach for the nearest strand (the frame, at the web's edge)
    return best || { si: -1, t: 0, p: [D[0]!, 0, D[2]!] };
  }
  footWorld(att: Att): Vec3 { if (att.si < 0) return [...att.p!] as Vec3; const s = this.web.segs[att.si]!; return v3.lerp(this.sim.pos(s.a), this.sim.pos(s.b), att.t); }
  footRest(att: Att): Vec3 { if (att.si < 0) return [...att.p!] as Vec3; const s = this.web.segs[att.si]!, A = this.web.nodes[s.a]!, B = this.web.nodes[s.b]!; return [lerp(A.x, B.x, att.t), 0, lerp(A.z, B.z, att.t)]; }
  center(): Vec3 {
    const flexY = this.flex ? this.flex.y : 0;
    return [this.pos[0] + this.wd[0], (-0.035 + this.tuck.x * 0.012) * SC + flexY + this.wd[1], this.pos[1] + this.drop.x + this.wd[2]];
  }
  matrix(): Mat4 { const { f, r, dz } = this.axes(), c = this.center(), s = SC; return new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, dz[0] * s, dz[1] * s, dz[2] * s, 0, c[0], c[1], c[2], 1]); }
  footTarget(L: Leg, ax: { f: Vec3; r: Vec3 }, c: Vec3, lead = 0): Vec3 {
    const D = LEGDEF[L.k]!, a = lerp(D[0], D[2], this.pose.x) * DEG, rr = lerp(D[1], D[3], this.pose.x) * (1 - 0.32 * this.tuck.x) * SC * LK;
    const lx = L.side * rr * Math.sin(a), ly = rr * Math.cos(a) + lead;
    return [c[0] + ax.r[0] * lx + ax.f[0] * ly, 0, c[2] + ax.r[2] * lx + ax.f[2] * ly];
  }
  hipLocal(L: Leg): Vec3 { const a = LEGDEF[L.k]![0] * DEG; return [L.side * 0.03 * Math.sin(a), 0.026 + 0.03 * Math.cos(a), 0]; }

  // ---- input from the web and the pointer
  sense(src: Vec2, mag: number) {
    if (this.busy || mag < 0.05) return;
    const dx = src[0] - this.pos[0], dz = src[1] - this.pos[1], dist = Math.hypot(dx, dz);
    this.interest += mag;
    if (dist > 0.1) { this.alertDir = Math.atan2(dz, dx); this.alertUntil = this.t + 2.6; this.liftUntil = this.t + 0.9; }
    if (this.interest > 5 && dist > 0.3) this.investigate(src);
  }
  tap() {
    if (this.task || this.dropS) return;
    if (this.flex || this.t - this.lastFlexEnd < 2.5) { this.flex = null; this.startDrop(); return; }
    this.flex = { t0: this.t, y: 0, f: 0 };
  }
  startDrop() {
    this.dropS = { phase: "fall", t0: this.t, zt: 0 }; this.onWeb = false; this.drop.set(-0.62, 2.2, 0.5);
    for (const L of this.legs) { L.free = this.footWorld(L.att!); L.step = null; }
  }

  // ---- plans
  walk(a: Vec2, b: Vec2, speed: number, state: string, lay: [number, number] | null = null): Walk { return { kind: "walk", a, b, speed, state, lay }; }
  investigate(src: Vec2) {
    const W = this.web, ang = Math.atan2(src[1] - W.H[1], src[0] - W.H[0]);
    const R = W.radii.reduce((best, R) => (Math.abs(wrapAngle(R.a - ang)) < Math.abs(wrapAngle(best.a - ang)) ? R : best), W.radii[0]!);
    const d = clamp(Math.hypot(src[0] - W.H[0], src[1] - W.H[1]), 0.18, R.L * 0.85), P: Vec2 = [W.H[0] + R.d[0] * d, W.H[1] + R.d[1] * d];
    this.interest = 0;
    this.task = { i: 0, steps: [{ kind: "turn", dir: R.a, state: "INVESTIGATING" }, this.walk(W.H, P, 0.42, "INVESTIGATING"), { kind: "wait", dur: 1.8, state: "PROBING", probe: true, dir: R.a },
      { kind: "turn", dir: R.a + Math.PI, state: "RETURNING" }, this.walk(P, W.H, 0.36, "RETURNING")] };
  }
  layRepair(si: number, steps: Step[]) {
    const s = this.web.segs[si]!, A = this.sim.rest(s.a), B = this.sim.rest(s.b), H = this.web.H;
    steps.push(this.walk(H, A, 0.5, "REPAIRING"), this.walk(A, B, 0.34, "REPAIRING", [si, s.a]), this.walk(B, H, 0.5, "REPAIRING"));
  }
  planRepair() {
    const W = this.web, S = this.sim, steps: Step[] = [];
    if (Math.hypot(this.pos[0] - W.H[0], this.pos[1] - W.H[1]) > 1e-3) steps.push(this.walk([this.pos[0], this.pos[1]], W.H, 0.6, "RETURNING"));
    const broken = W.segs.map((s, i) => [s, i] as const).filter(([s]) => BREAKABLE.has(s.type) && s.built < 1);
    const ang = ([s]: readonly [{ a: number }, number]) => { const n = W.nodes[s.a]!; return Math.atan2(n.z - W.H[1], n.x - W.H[0]); };
    if (broken.length > 12) {
      const down = W.segs.map((s, i) => [s, i] as const).filter(([s]) => (s.type === "spiral" || s.type === "stab") && s.built >= 1).map(([, i]) => i);
      steps.push({ kind: "dissolve", dur: 1.4, state: "TAKING DOWN", list: down });
      steps.push(this.walk(W.H, S.rest(W.spiral[0]!), 0.5, "REBUILDING"));
      W.spiralSegs.forEach((si) => { const s = W.segs[si]!; steps.push(this.walk(S.rest(s.a), S.rest(s.b), 1.5, "REBUILDING", [si, s.a])); });
      steps.push(this.walk(S.rest(W.spiral[W.spiral.length - 1]!), W.H, 0.5, "REBUILDING"));
      for (const g of W.stabGroups) {
        const s0 = W.segs[g[0]!]!; steps.push(this.walk(W.H, S.rest(s0.a), 0.5, "REBUILDING"));
        g.forEach((si) => { const s = W.segs[si]!; steps.push(this.walk(S.rest(s.a), S.rest(s.b), 0.5, "REBUILDING", [si, s.a])); });
        steps.push(this.walk(S.rest(W.segs[g[g.length - 1]!]!.b), W.H, 0.5, "REBUILDING"));
      }
      this.rebuild = { total: W.spiralSegs.length };
    } else broken.sort((x, y) => ang(x) - ang(y)).forEach(([, i]) => this.layRepair(i, steps));
    steps.push({ kind: "turn", dir: -Math.PI / 2, state: "SETTLING" });
    this.task = { i: 0, steps, repair: true };
  }
  ambient() {
    if (this.busy) return; const R = this.web.radii[Math.floor(this.rand() * this.web.radii.length)]!;
    this.liftUntil = this.t + 0.7; this.sim.kick(R.end, [0, 0.9, 0]);
  }
  /**
   * Card mode rest: drop whatever it was doing (a partly laid thread stays partly built, so
   * broken; a take-down in progress is called off and its threads stay up), walk back to the
   * hub at the return speed and turn head-down, as the repair plan's SETTLING step does.
   */
  abandon() {
    const T = this.task;
    if (!T) return;
    for (const s of T.steps) if (s.kind === "dissolve") for (const i of s.list) { const sg = this.web.segs[i]!; if (sg.built >= 1) sg.fade = 0; }
    this.rebuild = null;
    const W = this.web, steps: Step[] = [];
    if (Math.hypot(this.pos[0] - W.H[0], this.pos[1] - W.H[1]) > 1e-3) steps.push(this.walk([this.pos[0], this.pos[1]], W.H, 0.6, "RETURNING"));
    steps.push({ kind: "turn", dir: -Math.PI / 2, state: "SETTLING" });
    this.task = { i: 0, steps };
  }

  // ---- per step. `allowRepair`: false holds off repairs (card mode, asleep or just woken).
  update(dt: number, inp: { wary: boolean }, reduced: boolean, allowRepair: boolean) {
    const t = (this.t += dt), now = this.clock.t;
    this.interest = Math.max(0, this.interest - dt * 0.8);
    let headT = -Math.PI / 2, poseT = 1, tuckT = 0, liftT = t < this.liftUntil ? 1 : 0;
    this.speed = 0; this.probe = false; this.laying = -1;
    if (this.task && this.task.repair && !this.rebuild && now - this.sim.lastBreak > 1.5 && this.web.segs.filter((s) => BREAKABLE.has(s.type) && s.built < 1).length > 12) this.task = null;
    if (this.task) {
      const T = this.task, s = T.steps[T.i];
      if (!s) { this.task = null; this.rebuild = null; this.pos = [this.web.H[0], this.web.H[1]]; }
      else {
        this.state = s.state;
        if (s.kind === "walk") {
          let budget = dt * (reduced ? 50 : this.gate), w: Step | undefined = s;
          while (w && w.kind === "walk") { // carry movement across short segments within one frame
            const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]) || 1e-6, need = (L - (w.s || 0)) / w.speed, use = Math.min(budget, need);
            w.s = (w.s || 0) + use * w.speed; budget -= use; const k = Math.min(1, w.s / L);
            this.pos = [lerp(w.a[0], w.b[0], k), lerp(w.a[1], w.b[1], k)]; this.speed = reduced ? 0 : w.speed * this.gate; this.state = w.state;
            if (L > 1e-3) headT = Math.atan2(w.b[1] - w.a[1], w.b[0] - w.a[0]); else headT = this.head.target;
            if (w.lay) { const sg = this.web.segs[w.lay[0]]!; sg.from = w.lay[1]; sg.built = Math.max(sg.built, k); sg.snap = 0; if (k < 1) this.laying = w.lay[0]; }
            if (k < 1) break; T.i++; w = T.steps[T.i]; if (budget <= 1e-6) break;
          }
          poseT = 0;
        } else if (s.kind === "turn") { headT = s.dir; poseT = 0.35; if (reduced || Math.abs(wrapAngle(s.dir - this.head.x)) < 0.05) T.i++; }
        else if (s.kind === "wait") { s.t = (s.t || 0) + dt; headT = s.dir; poseT = 0.3; liftT = 1; this.probe = true; if (s.t >= s.dur) T.i++; }
        else {
          s.t = (s.t || 0) + dt; const k = Math.min(1, s.t / s.dur); headT = this.head.target;
          for (const i of s.list) this.web.segs[i]!.fade = k;
          if (k >= 1) { for (const i of s.list) { const sg = this.web.segs[i]!; sg.built = 0; sg.fade = 0; } T.i++; }
        }
      }
    }
    if (this.flex) {
      const k = t - this.flex.t0; this.state = "WEB-FLEXING";
      if (k > 1.9 || reduced) { this.flex = null; this.lastFlexEnd = t; }
      else { const env = Math.sin((Math.PI * k) / 1.9), ph = Math.sin(2 * Math.PI * 2.2 * k); this.flex.y = -0.012 * SC * ph * env; this.flex.f = 90 * ph * env; }
    }
    if (this.dropS) {
      const D = this.dropS;
      if (D.phase === "fall") { this.state = "ON DRAGLINE"; tuckT = 1; if (t - D.t0 > 4) { D.phase = "climb"; D.zt = this.drop.x; } }
      else {
        this.state = "CLIMBING"; tuckT = 1; D.zt = Math.min(0, D.zt + 0.22 * dt); this.drop.set(D.zt, 6, 1);
        if (this.drop.x > -0.004 && D.zt >= 0) { this.dropS = null; this.drop.set(0, 6, 1); this.drop.snap(); this.onWeb = true; this.pos = [this.web.H[0], this.web.H[1]]; this.plant(); }
      }
      const hang = clamp(-this.drop.x / 0.62, 0, 1); this.pos[0] = this.web.H[0] + 0.03 * Math.sin(t * 1.4) * hang;
    }
    if (!this.busy) {
      const broken = this.web.segs.some((s) => BREAKABLE.has(s.type) && s.built < 1);
      if (broken && now - this.sim.lastBreak > 2.2 && !reduced && allowRepair) { this.planRepair(); }
      else {
        if (reduced && broken) { for (const s of this.web.segs) if (BREAKABLE.has(s.type)) { s.built = 1; s.snap = 0; } this.plant(); }
        const alert = t < this.alertUntil; this.state = inp.wary ? "WARY" : alert ? "ALERT" : "RESTING";
        if (alert) { headT = this.alertDir; poseT = 0.45; } if (inp.wary) { tuckT = 1; poseT = 1; headT = this.head.x; }
      }
    }
    // heading: a spider can only turn as fast as its legs can re-plant, so turns are rate-limited and gated by the gait
    const diff = wrapAngle(headT - this.head.x); this.head.target = headT;
    if (reduced) this.head.x = headT; else { const rate = (this.task ? 2.2 : 1.5) * this.gate; this.head.x += clamp(diff * 6 * dt, -rate * dt, rate * dt); }
    this.pose.set(poseT); this.tuck.set(tuckT); this.lift.set(liftT);
    for (const s of [this.pose, this.tuck, this.lift, this.drop]) { if (reduced) s.snap(); else s.step(dt); }
    // gait: two alternating groups of four; a foot lifts when it lags its target, and lands on the nearest live thread
    const ax = this.axes(), c = this.plane(), B = this.matrix(), walking = this.speed > 0.02, segs = this.web.segs;
    let maxErr = 0;
    for (const L of this.legs) {
      if (!this.onWeb) {
        const a = LEGDEF[L.k]![2] * DEG, D = M4.apply3(B, [L.side * 0.19 * Math.sin(a), 0.19 * Math.cos(a), 0.03]);
        L.free = reduced ? D : v3.lerp(L.free || D, D, 1 - Math.exp(-dt * 6)); continue;
      }
      const D = this.footTarget(L, ax, c);
      if (reduced) { L.att = this.snap(D); L.step = null; continue; }
      if (L.step) {
        L.step.p += dt / L.step.dur;
        if (L.step.p >= 1) { L.att = L.step.to; L.step = null; if (L.att.si >= 0) { const s = segs[L.att.si]!; this.sim.kick(s.a, [0, 0.09, 0]); this.sim.kick(s.b, [0, 0.09, 0]); } }
        continue;
      }
      const att = L.att!;
      const lost = att.si >= 0 && (segs[att.si]!.built < 1 || segs[att.si]!.fade > 0);
      const F = this.footRest(att), err = Math.hypot(F[0] - D[0], F[2] - D[2]); maxErr = Math.max(maxErr, err);
      const thr = (walking ? 0.07 : 0.05) * SC;
      if ((err > thr || lost) && !this.legs.some((o) => o.step && o.group !== L.group)) {
        const to = this.snap(walking ? this.footTarget(L, ax, c, 0.06 * SC) : D, lost ? att.si : -1); if (to.si < 0) to.p = v3.lerp(c, D, 0.6); const R = this.footRest(to);
        if (lost || Math.hypot(R[0] - F[0], R[2] - F[2]) > 0.025 * SC) L.step = { from: this.footWorld(att), to, p: 0, dur: walking ? clamp(0.12 / Math.max(this.speed, 0.1), 0.13, 0.3) : 0.28 };
      }
    }
    this.gate = reduced ? 1 : clamp(1 - (maxErr - 0.11 * SC) / (0.08 * SC), 0.06, 1);
    // weight on the silk: planted feet pull their threads toward the spider and down; flexing pumps them
    const load = this.sim.load; load.fill(0);
    if (this.onWeb)
      for (const L of this.legs) {
        if (L.step || !L.att || L.att.si < 0) continue; const s = segs[L.att.si]!, f = [WEIGHT[0]!, WEIGHT[1]! + (this.flex ? this.flex.f : 0), WEIGHT[2]!];
        for (let c3 = 0; c3 < 3; c3++) { load[s.a * 3 + c3]! += f[c3]! * (1 - L.att.t); load[s.b * 3 + c3]! += f[c3]! * L.att.t; }
      }
    else { const j = this.web.hub * 3; load[j + 2]! -= 60; load[j + 1]! -= 10; } // hanging from the dragline
    // the body rides the threads under its feet, through a soft spring (sway)
    let dx = 0, dy = 0, dz = 0, n = 0;
    if (this.onWeb) for (const L of this.legs) { if (!L.att || L.step) continue; const w = this.footWorld(L.att), r = this.footRest(L.att); dx += w[0] - r[0]; dy += w[1] - r[1]; dz += w[2] - r[2]; n++; }
    const tgt: Vec3 = n ? [dx / n, dy / n, dz / n] : [0, 0, 0];
    if (reduced) { this.wd = tgt; this.wv = [0, 0, 0]; }
    else {
      const m = Math.max(1, Math.ceil(dt * 240)), h = dt / m, w = 11, z = 0.45;
      for (let s = 0; s < m; s++) for (let i = 0; i < 3; i++) { this.wv[i]! += (w * w * (tgt[i]! - this.wd[i]!) - 2 * z * w * this.wv[i]!) * h; this.wd[i]! += this.wv[i]! * h; }
    }
  }
  settled() {
    return !this.busy && this.legs.every((L) => !L.step) && Math.abs(wrapAngle(this.head.target - this.head.x)) < 0.004
      && [this.pose, this.tuck, this.lift, this.drop].every((s) => s.settled()) && Math.hypot(...this.wv) < 2e-3 && this.t > this.alertUntil;
  }
  // leg joints in world space: hip, knee, ankle, foot. Knees arch up and outward; the last segment drops onto the thread
  legJoints(L: Leg, B: Mat4): [Vec3, Vec3, Vec3, Vec3] {
    const H = M4.apply3(B, this.hipLocal(L)), def = LEGDEF[L.k]!, l1 = def[4] * SC * LK, l2 = def[5] * SC * LK * 0.74, l3 = def[5] * SC * LK * 0.36;
    let F: Vec3;
    if (!this.onWeb) F = L.free!;
    else if (L.step) { const e = smooth(Math.min(1, L.step.p)); F = v3.lerp(L.step.from, this.footWorld(L.step.to), e); F[1] -= 0.05 * SC * Math.sin(Math.PI * e); }
    else F = this.footWorld(L.att!);
    if (L.k === 0 && this.lift.x > 0.01 && this.onWeb) {
      const tap = this.probe ? 0.55 + 0.45 * Math.sin(this.t * 9 + (L.side > 0 ? 0 : 1.6)) : 1;
      F = v3.lerp(F, M4.apply3(B, [L.side * 0.1, 0.3, 0.14]), clamp(this.lift.x * tap, 0, 1));
    }
    let lat: Vec3 = [F[0] - H[0], 0, F[2] - H[2]]; const ll = Math.hypot(lat[0], lat[2]) || 1; lat = [lat[0] / ll, 0, lat[2] / ll];
    const A: Vec3 = [F[0] - lat[0] * l3 * 0.3, F[1] - l3 * 0.95, F[2] - lat[2] * l3 * 0.3];
    let u = v3.sub(A, H), d = v3.len(u); u = v3.scale(u, 1 / (d || 1));
    if (d > l1 + l2 - 1e-3) d = l1 + l2 - 1e-3;
    const side = v3.scale(this.axes().r, L.side); let perp: Vec3 = [lat[2], 0, -lat[0]]; if (v3.dot(perp, side) < 0) perp = v3.scale(perp, -1);
    const bend = v3.norm(v3.add([0, -1, 0], v3.scale(perp, 0.55))), nrm = v3.norm(v3.sub(bend, v3.scale(u, v3.dot(bend, u))));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [H, v3.add(H, v3.add(v3.scale(u, a), v3.scale(nrm, hh))), A, F];
  }
}
