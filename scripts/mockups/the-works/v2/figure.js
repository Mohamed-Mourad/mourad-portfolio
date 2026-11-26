// The person (prompt 08): one figure for all three cards, modelled in code (our own work, no asset),
// rigid tapered segments on a 17-joint skeleton. At the band's scale the figure is about 190 CSS px
// tall and 10 hairlines wide at the shoulders, so skin deformation at the joints spans less than one
// hairline: overlapping capsules read the same as a skinned mesh (09 §7).
// Motion is procedural: the hand follows a target through a critically damped filter (ω 20 rad/s,
// 2/ω = 100 ms of lag), the arm solves two-bone IK inside human limits, and when the target is
// out of reach the body turns, leans, then steps within its lane; past that, the arm points.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, frame, basis, mul, S, crit, cs, DEG } from "./kit.js";

// Proportions, in cm (1 world unit = 1 cm). 175 tall.
const P = {
  pelvisY: 95, waist: 12, shoulderUp: 50, neckUp: 55, headUp: 13, shoulderW: 18.5, hipW: 9,
  upper: 30, fore: 26, hand: 7, thigh: 44, shin: 44, ankleY: 8,
};
const REACH = P.upper + P.fore + P.hand; // shoulder to hand centre, arm straight: 63
export const FIGURE_REACH = REACH;

/** Timing shared by every card (prompt 08: one grammar). */
export const GRAMMAR = {
  handOmega: 20, // follow: 2/ω = 100 ms lag on a moving cursor
  releaseOmega: 8, // arm lowers on leave: within 1% in 0.83 s
  yawOmega: 12, // turn toward the cursor; first frame moves
  rootOmega: 5.5, // steps
  leanOmega: 10,
  maxLean: 15 * DEG,
};

function meshes(band) {
  const up = (k, m) => band.upload(`fig:${k}`, m);
  up("head", new Mesh().ellipsoid(10, 12.2, 10.8));
  up("neck", new Mesh().capsule(8, 5, 4.6));
  up("chest", new Mesh().lathe([[0, 0.1], [0, 13.6], [8, 14.6], [20, 16.4], [30, 17.6], [36, 16.8], [40, 12], [42, 0.1]], { sz: 0.6 }));
  up("hips", new Mesh().lathe([[-24, 0.1], [-22, 9], [-15, 15.4], [-6, 15.4], [0, 13.8], [0, 0.1]], { sz: 0.66 }));
  up("ball", new Mesh().ellipsoid(5.6, 5.6, 5.6, 12));
  up("upper", new Mesh().capsule(P.upper, 5.2, 4.3));
  up("fore", new Mesh().capsule(P.fore, 4.2, 3.2));
  up("hand", new Mesh().ellipsoid(3.8, 6.2, 2.4, 12));
  up("finger", new Mesh().capsule(7, 1.3, 1.1));
  up("thigh", new Mesh().capsule(P.thigh, 7.6, 6));
  up("shin", new Mesh().capsule(P.shin, 5.8, 4.6));
  up("foot", new Mesh().ellipsoid(4.6, 3.6, 12.5, 12));
}

/** Two-bone IK: elbow (or knee) position for root A, target T, lengths a and b, bending toward pole. */
function twoBone(A, T, a, b, pole) {
  const d0 = V.sub(T, A);
  const d = clamp(V.len(d0), Math.abs(a - b) + 1, a + b - 0.6);
  const dir = V.norm(d0);
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  let pn = V.sub(pole, V.mul(dir, V.dot(pole, dir)));
  pn = V.len(pn) < 1e-4 ? [0, -1, 0] : V.norm(pn);
  const mid = V.add(A, V.add(V.mul(dir, x), V.mul(pn, h)));
  return { mid, end: V.add(A, V.mul(dir, d)) };
}

export class Figure {
  /**
   * @param band the card's band
   * @param o.home root x at rest; o.z its depth; o.lane [min, max] root x it may step within;
   *          o.restYaw facing at rest (0 faces the camera, +90° faces right)
   */
  constructor(band, o) {
    meshes(band);
    this.o = o;
    this.root = cs(o.home);
    this.yaw = cs(o.restYaw);
    this.lean = cs(0);
    this.leanDir = [1, 0, 0];
    this.hand = [cs(0), cs(0), cs(0)];
    this.handInit = false;
    this.engaged = false;
    this.pointing = 0;
    this.rootTarget = o.home;
    const f = this.facing(o.restYaw);
    const l = this.left(o.restYaw);
    this.feet = {
      L: { p: [o.home + l[0] * P.hipW - f[0] * 3, o.z + l[2] * P.hipW - f[2] * 3], step: null },
      R: { p: [o.home - l[0] * P.hipW + f[0] * 3, o.z - l[2] * P.hipW + f[2] * 3], step: null },
    };
    this.solve();
  }
  facing(y = this.yaw.x) {
    return [Math.sin(y), 0, Math.cos(y)];
  }
  left(y = this.yaw.x) {
    return [Math.cos(y), 0, -Math.sin(y)];
  }
  /** The arm that reaches: the one nearer the camera. */
  get side() {
    return this.yaw.x >= 0 ? "R" : "L";
  }
  shoulder(sideName, pelvis, up2) {
    const s = sideName === "L" ? 1 : -1;
    return V.add(V.add(pelvis, V.mul(up2, P.shoulderUp)), V.mul(this.left(), s * P.shoulderW));
  }
  restHand(sideName) {
    const s = sideName === "L" ? 1 : -1;
    const sh = this.shoulder(sideName, [this.root.x, P.pelvisY, this.o.z], [0, 1, 0]);
    return V.add(V.add(sh, [0, -(P.upper + P.fore + 2), 0]), V.add(V.mul(this.facing(), 7), V.mul(this.left(), s * 3)));
  }

  /**
   * One step of the person. input.target: the world point the hand should be at (null = not engaged).
   * input.reduced: no filtering, the pose is cut (prompt 08: a single-frame "hand at the cursor" pose).
   */
  update(dt, { target = null, reduced = false } = {}) {
    const o = this.o;
    this.engaged = !!target;
    // 1. Facing: toward the target, 3/4 so the body stays readable; at rest, the rest facing.
    let yawT = o.restYaw;
    if (target) {
      const dx = target[0] - this.root.x;
      yawT = Math.abs(dx) < 12 ? this.yaw.x : Math.sign(dx) * (40 + 32 * clamp(Math.abs(dx) / 90, 0, 1)) * DEG;
    }
    // 2. Where the hand goes: the target, filtered (the human lag); at rest, the hanging hand.
    const side = this.side;
    const goal = target ?? this.restHand(side);
    if (!this.handInit || reduced) {
      this.hand.forEach((s, i) => ((s.x = goal[i]), (s.v = 0)));
      this.handInit = true;
    } else {
      const w = target ? GRAMMAR.handOmega : GRAMMAR.releaseOmega;
      this.hand.forEach((s, i) => crit(s, goal[i], w, dt));
    }
    const H = this.hand.map((s) => s.x);
    // 3. Step: only when the hand needs it, within the lane, with a dead zone so small moves don't walk.
    if (target) {
      const dx = H[0] - this.root.x;
      const comfy = 58;
      if (Math.abs(dx) > comfy + 10) this.rootTarget = clamp(H[0] - Math.sign(dx) * comfy, o.lane[0], o.lane[1]);
    } else this.rootTarget = o.home;
    if (reduced) {
      this.root.x = this.rootTarget;
      this.root.v = 0;
      this.yaw.x = yawT;
      this.yaw.v = 0;
    } else {
      crit(this.root, this.rootTarget, GRAMMAR.rootOmega, dt);
      crit(this.yaw, yawT, GRAMMAR.yawOmega, dt);
    }
    // 4. Lean: toward the hand, only for what the arm can't reach standing.
    const sh0 = this.shoulder(this.side, [this.root.x, P.pelvisY, o.z], [0, 1, 0]);
    const excess = target ? V.len(V.sub(H, sh0)) - REACH * 0.9 : 0;
    const leanT = clamp(excess / 60, 0, 1) * GRAMMAR.maxLean;
    const hd = [H[0] - this.root.x, 0, H[2] - o.z];
    if (target && Math.hypot(hd[0], hd[2]) > 1) this.leanDir = V.norm(hd);
    if (reduced) this.lean.x = leanT;
    else crit(this.lean, leanT, GRAMMAR.leanOmega, dt);
    // 5. Feet: plant, and step the foot farthest from home when it drifts.
    const f = this.facing(), l = this.left();
    for (const k of ["L", "R"]) {
      const foot = this.feet[k];
      const s = k === "L" ? 1 : -1;
      const home = [this.root.x + l[0] * s * P.hipW + f[0] * -s * 3 + this.root.v * 0.12, o.z + l[2] * s * P.hipW + f[2] * -s * 3];
      if (reduced) {
        foot.p = home;
        foot.step = null;
        continue;
      }
      if (foot.step) {
        foot.step.k += dt / 0.3;
        const e = clamp(foot.step.k, 0, 1);
        const ee = e * e * (3 - 2 * e);
        foot.p = [foot.step.from[0] + (home[0] - foot.step.from[0]) * ee, foot.step.from[1] + (home[1] - foot.step.from[1]) * ee];
        foot.lift = Math.sin(Math.PI * e) * 7;
        if (e >= 1) foot.step = null;
      } else {
        foot.lift = 0;
        const other = this.feet[k === "L" ? "R" : "L"];
        if (!other.step && Math.hypot(foot.p[0] - home[0], foot.p[1] - home[1]) > 10) foot.step = { from: foot.p, k: 0 };
      }
    }
    this.solve(H, !!target);
  }

  /** Joint positions from the state. */
  solve(H = null, engaged = false) {
    const o = this.o;
    const f = this.facing(), l = this.left();
    const ang = this.lean.x;
    const up2 = V.norm(V.add(V.mul([0, 1, 0], Math.cos(ang)), V.mul(this.leanDir, Math.sin(ang))));
    const spread = Math.hypot(this.feet.L.p[0] - this.feet.R.p[0], this.feet.L.p[1] - this.feet.R.p[1]);
    const pelvis = V.add([this.root.x, P.pelvisY - Math.max(0, spread - 22) * 0.12, o.z], V.mul(this.leanDir, -Math.sin(ang) * 9));
    const waist = V.add(pelvis, V.mul(up2, P.waist));
    const neck = V.add(pelvis, V.mul(up2, P.neckUp));
    const J = { pelvis, waist, neck, up2, f, l };
    // The head looks toward the hand when engaged.
    const look = engaged && H ? V.norm(V.sub(H, neck)) : f;
    J.head = V.add(neck, V.mul(V.norm(V.add(V.mul(up2, 0.9), V.mul(look, 0.22))), P.headUp));
    const reach = this.side;
    for (const k of ["L", "R"]) {
      const s = k === "L" ? 1 : -1;
      const sh = this.shoulder(k, pelvis, up2);
      let tgt = k === reach && H ? H : this.restHandAt(k, sh, up2);
      // Never stretch: past reach, the arm straightens toward the target and points.
      const d = V.sub(tgt, sh), dl = V.len(d);
      let point = 0;
      if (k === reach && H) {
        point = clamp((dl - REACH * 0.96) / 6, 0, 1);
        this.pointing = point;
      }
      if (dl > REACH * 0.97) tgt = V.add(sh, V.mul(V.norm(d), REACH * 0.97));
      const hdir = V.norm(V.sub(tgt, sh));
      const wrist = V.sub(tgt, V.mul(hdir, P.hand));
      const pole = V.norm(V.add(V.add([0, -1, 0], V.mul(l, s * 0.6)), V.mul(f, -0.4)));
      const { mid: elbow, end } = twoBone(sh, wrist, P.upper, P.fore, pole);
      J[`sh${k}`] = sh;
      J[`el${k}`] = elbow;
      J[`wr${k}`] = end;
      J[`hd${k}`] = V.add(end, V.mul(V.norm(V.sub(end, elbow)), P.hand));
      J[`pt${k}`] = point;
      // Legs.
      const hip = V.add(V.add(pelvis, V.mul(l, s * P.hipW)), [0, -3, 0]);
      const foot = this.feet[k];
      const ankle = [foot.p[0], P.ankleY + (foot.lift ?? 0), foot.p[1]];
      const { mid: knee, end: ank } = twoBone(hip, ankle, P.thigh, P.shin, V.norm(V.add(f, [0, 0.1, 0])));
      J[`hp${k}`] = hip;
      J[`kn${k}`] = knee;
      J[`an${k}`] = ank;
    }
    this.J = J;
    this.handPos = J[`hd${reach}`];
    return J;
  }
  restHandAt(k, sh, up2) {
    const s = k === "L" ? 1 : -1;
    return V.add(V.add(sh, V.mul(up2, -(P.upper + P.fore + 2))), V.add(V.mul(this.facing(), 7), V.mul(this.left(), s * 3)));
  }

  /** The draw list: the figure, engraved solid with a stronger contour (rim). */
  draws({ tone = 0.36, rim = 0.62, reveal = null, alpha = 1 } = {}) {
    const J = this.J, f = J.f, l = J.l;
    const out = [];
    const D = (mesh, m) => out.push({ mesh: `fig:${mesh}`, m, tone: tone * alpha, rim: rim * alpha, amb: 0.72, weight: 0.5, reveal });
    const seg = (mesh, a, b) => D(mesh, frame(a, V.sub(b, a), f));
    D("hips", basis(J.waist, l, [0, 1, 0], f));
    D("chest", basis(J.waist, l, J.up2, V.norm(V.cross(l, J.up2))));
    seg("neck", V.add(J.neck, V.mul(J.up2, -4)), J.head);
    D("head", frame(J.head, V.sub(J.head, J.neck), f));
    for (const k of ["L", "R"]) {
      D("ball", M4.T(...J[`sh${k}`]));
      seg("upper", J[`sh${k}`], J[`el${k}`]);
      seg("fore", J[`el${k}`], J[`wr${k}`]);
      const hc = V.lerp(J[`wr${k}`], J[`hd${k}`], 0.55);
      D("hand", frame(hc, V.sub(J[`hd${k}`], J[`wr${k}`]), l));
      if (J[`pt${k}`] > 0.05) {
        const dir = V.norm(V.sub(J[`hd${k}`], J[`wr${k}`]));
        D("finger", mul(frame(J[`hd${k}`], dir, l), S(1, J[`pt${k}`], 1)));
      }
      seg("thigh", J[`hp${k}`], J[`kn${k}`]);
      seg("shin", J[`kn${k}`], J[`an${k}`]);
      const toe = V.add(J[`an${k}`], V.add(V.mul(f, 8), [0, -4, 0]));
      D("foot", basis(toe, l, [0, 1, 0], f));
    }
    return out;
  }
}
