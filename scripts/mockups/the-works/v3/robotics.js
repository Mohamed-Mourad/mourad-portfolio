// Robotics (prompt 09): the person holds a tablet that controls the concept finishing robot. Loop
// (12.6 s, three strips of 4.2 s): they tap the tablet; the robot rolls one strip along the wall
// (the view travels with it, so the wall slides by), reaches the wall and sands a strip from rough
// to smooth, bottom to top, throwing dust; it retracts; the next tap. The wall's rough texture
// repeats every three strips (100 cm), so the loop's first and last frames are the same.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, frame, camera, mul, seg, easeInOut, BAND_H, DEG } from "./kit.js";
import { sample, solve, alive, figureDraw } from "./figure2d.js";

export const LOOP = 12.6;
const PER = 4.2;
export const KEY = PER + 2.9; // the key beat: the robot mid-strip, the tablet raised
const STRIP = 100 / 3;

const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function robotics(band) {
  const W = band.W;
  const cam = { yaw: -28 * DEG, el: 10 * DEG, target: [0, 80, 0] };
  const { vp, eye } = camera(W, BAND_H, cam);
  const hw = (W / BAND_H) * 568 * Math.tan(11 * DEG);
  const root = -hw + 42, zf = 30;
  const wallZ = -70;
  band.upload("wall", new Mesh().box(0, 85, wallZ - 4, 2 * hw + 400, 170, 8)); // stops short of the band's top: ground above it
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  band.upload("cylY", new Mesh().cyl(0, 0, 0, 1, 1, 24));
  band.upload("tablet", new Mesh().rrect(0, 0, 0, 26, 18, 2.5, 1.2));
  const TS = 1.8; // hero scale, like the other props
  const cx = -hw + 0.72 * 2 * hw;
  const base = [cx, 0, 26];
  const yS = 96, L1 = 84, L2 = 72, LW = 16, PAD = 4;
  const Xw = base[0] - 62; // the strip the robot works (fixed in view; the wall moves)
  const Lx = Xw - STRIP / 2;
  const ik = (tx, ty, s = 0) => {
    const w = [tx, ty, wallZ + PAD + LW + s];
    const dx = w[0] - base[0], dz = w[2] - base[2];
    const yaw = Math.atan2(dx, -dz);
    const r = Math.hypot(dx, dz), h = w[1] - yS;
    const d = clamp(Math.hypot(r, h), 10, L1 + L2 - 0.5);
    const c2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
    const el = -Math.acos(c2);
    const sh = Math.atan2(h, r) - Math.atan2(L2 * Math.sin(el), L1 + L2 * Math.cos(el));
    return { yaw, sh, el };
  };
  const pose = (q) => {
    const f = [Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
    const sh = [base[0], yS, base[2]];
    const e = [sh[0] + f[0] * L1 * Math.cos(q.sh), sh[1] + L1 * Math.sin(q.sh), sh[2] + f[2] * L1 * Math.cos(q.sh)];
    const a2 = q.sh + q.el;
    const w = [e[0] + f[0] * L2 * Math.cos(a2), e[1] + L2 * Math.sin(a2), e[2] + f[2] * L2 * Math.cos(a2)];
    return { sh, e, w, tool: [w[0], w[1], w[2] - LW] };
  };
  const lerpQ = (a, b, k) => ({ yaw: a.yaw + (b.yaw - a.yaw) * k, sh: a.sh + (b.sh - a.sh) * k, el: a.el + (b.el - a.el) * k });
  const park = ik(base[0] - 40, 124, 26);
  const Y0 = 30, Y1 = 152;
  const workY = (tau) => Y0 + (Y1 - Y0) * easeInOut(seg(tau, 2.0, 3.7));

  // The person: standing, the tablet held up at the chest; taps with the near hand; steps as the view travels.
  const tabletAt = [34, 118];
  const HOLD = { y: 95, lean: 3, head: -14, handN: [30, 114], handF: [26, 112] };
  const TAP = { ...HOLD, handN: [36, 119] };
  const LOOK = { ...HOLD, head: 8 };
  const STEP1 = { ...LOOK, hN: 14, kN: 12, hF: -10, kF: 4 };
  const STEP2 = { ...LOOK, hN: -8, kN: 4, hF: 12, kF: 12 };
  const cycle = (o) => [
    [o, HOLD],
    [o + 0.2, TAP],
    [o + 0.4, HOLD],
    [o + 0.7, STEP1],
    [o + 1.15, STEP2],
    [o + 1.6, LOOK],
    [o + 3.7, LOOK],
    [o + 4.2, HOLD],
  ];
  const keys = [...cycle(0), ...cycle(PER).slice(1), ...cycle(2 * PER).slice(1)];

  return {
    loop: LOOP,
    key: KEY,
    frame(t, { reveal = null, columns = null } = {}) {
      const c = Math.floor(t / PER), tau = t - c * PER;
      const pan = STRIP * easeInOut(seg(tau, 0.4, 1.6));
      // The finished wall: everything right of the current strip, plus the strip as far as the pad has been.
      const fin = [];
      if (tau < 1.6) fin.push([Lx + pan, 9999, -10, 220]);
      else {
        fin.push([Lx + STRIP, 9999, -10, 220]);
        const top = tau >= 3.7 ? 220 : tau >= 2.0 ? workY(tau) + 12 : -10;
        fin.push([Lx, Lx + STRIP, -10, top]);
      }
      // The robot's arm.
      let q = park, contact = false, sand = 0;
      if (tau >= 1.6 && tau < 2.0) q = lerpQ(park, ik(Xw, Y0, 0), easeInOut(seg(tau, 1.6, 2.0)));
      else if (tau >= 2.0 && tau < 3.7) {
        sand = Math.sin(tau * 2 * Math.PI * 7) * 1.4;
        q = ik(Xw + sand, workY(tau));
        contact = true;
      } else if (tau >= 3.7) q = lerpQ(ik(Xw, Y1, 12), park, easeInOut(seg(tau, 3.85, 4.2)));
      const draws = [];
      draws.push({ mesh: "wall", tone: 0.2, amb: 0.8, rough: true, fin, period: 100, roughOff: c * STRIP + pan, weight: 0.5 });
      const D = (mesh, m, v, amb = 0.4) => draws.push({ mesh, tone: Math.min(1, v * 1.45), amb, m, weight: 0.5, rim: 0.12 });
      const bob = tau > 0.4 && tau < 1.6 ? Math.sin(seg(tau, 0.4, 1.6) * Math.PI * 4) * 0.6 : 0;
      D("unit", mul(M4.T(base[0], 22 + bob, base[2]), S(70, 20, 46)), 0.5);
      for (const [dx, dz] of [[-24, 24], [24, 24], [-24, -24], [24, -24]]) D("cylY", mul(M4.T(base[0] + dx, 9, base[2] + dz), M4.rx(90 * DEG), S(9, 8, 9)), 0.3);
      D("cylY", mul(M4.T(base[0], 36 + bob, base[2]), S(16, 8, 16)), 0.62);
      D("unit", mul(M4.T(base[0], 36 + (yS - 36) / 2, base[2]), M4.ry(-q.yaw), S(13, yS - 36, 13)), 0.55);
      const P = pose(q);
      const link = (a, b, w, v) => D("unit", mul(frame(V.lerp(a, b, 0.5), V.sub(b, a)), S(w, V.len(V.sub(b, a)), w)), v);
      link(P.sh, P.e, 11, 0.7);
      link(P.e, P.w, 9, 0.7);
      for (const j of [P.sh, P.e, P.w]) D("cylY", mul(M4.T(...j), M4.rz(Math.PI / 2), S(7.5, 13, 7.5)), 0.85);
      link(P.w, [P.tool[0], P.tool[1], P.tool[2] + PAD], 5, 0.8);
      D("unit", mul(M4.T(P.tool[0], P.tool[1], P.tool[2] + PAD / 2), S(STRIP - 3, 24, PAD)), contact ? 0.95 : 0.8);
      // Dust: thrown off the pad while it sands, falling; a pure function of time (seamless, seekable).
      if (tau > 2.0 && tau < 4.6) {
        for (let j = 0; j < 68; j++) {
          const tb = 2.0 + j * 0.025, age = tau - tb;
          if (age < 0 || age > 0.85 || tb > 3.7) continue;
          const y0 = workY(tb);
          const r1 = hash(j, c), r2 = hash(j + 50, c), r3 = hash(j + 99, c);
          const p = [Xw + (r1 - 0.5) * STRIP + (r2 - 0.5) * 30 * age, y0 - 10 + (20 + 30 * r2) * age - 0.5 * 160 * age * age, wallZ + 6 + (25 + 40 * r3) * age];
          draws.push({ mesh: "unit", m: mul(M4.T(...p), S(3, 3, 3)), tone: 0.9 * (1 - age / 0.85), amb: 1, weight: 0.3 });
        }
      }
      // The person and the tablet.
      const pose2 = alive(sample(keys, t), t, LOOP);
      const J = solve(pose2);
      const TM = mul(M4.T(root + tabletAt[0] + 6, tabletAt[1] + 2, zf + 5), M4.rx(-48 * DEG), M4.ry(10 * DEG), S(TS));
      draws.push({ mesh: "tablet", m: TM, tone: 0.5, amb: 0.7, weight: 0.3, rim: 0.2 });
      const tap = tau < 0.5 ? clamp(1 - Math.abs(tau - 0.25) / 0.25, 0, 1) : 0;
      // Its screen: the wall's strips as a row of cells, done ones filled, the current one in the accent.
      for (let i = 0; i < 5; i++) {
        const done = i < 2 || (i === 2 && tau >= 3.7);
        const cur = i === 2;
        draws.push({ mesh: "unit", m: mul(TM, M4.T(-9 + i * 4.5, 1.5, 0.9), S(3.4, 8, 0.4)), tone: (done ? 0.95 : cur ? 0.8 : 0.32) + (cur ? tap * 0.2 : 0), accent: cur ? 0.55 + tap * 0.45 : 0, amb: 1, weight: 0.24 });
      }
      draws.push({ mesh: "unit", m: mul(TM, M4.T(0, -5.5, 0.9), S(20, 2.4, 0.4)), tone: 0.6 + tap * 0.4, accent: tap * 0.6, amb: 1, weight: 0.24 });
      draws.push(figureDraw(J, { o: [root, 0, zf], tone: 0.4, gap: 7, reveal }));
      const labels = [{ text: "Concept", x: W - (W < 700 ? 16 : 24), y: BAND_H - 16, align: "right" }];
      return { vp, eye, draws, labels, columns, reveal, light: [0.55, 0.7, 0.6] };
    },
  };
}
