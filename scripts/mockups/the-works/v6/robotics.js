// Robotics, v6 (prompt 12): the main subject is the robot finishing the wall. A readable machine,
// built from clean hard-surface planes: a wheeled base, a vertical column, a two-segment arm and a
// flat tool head pressed to the wall. The wall is a calm, even surface: rough plaster is a light,
// even broken-line texture; the finished strip is continuous, brighter lines, growing where the
// tool has passed. The person stands at the left, three-quarter from behind, upper body only (cut
// by the band's foot), holding a tablet at chest height in both hands, with a small control
// layout (no text). The Robotics accent appears only on purpose: the tablet's active control and a
// small status light on the robot. Loop (12.6 s, three strips): tap; the robot rolls one strip
// along (the view travels with it, the wall slides by); it presses the tool to the wall and works
// a strip bottom to top; it retracts; the next tap. The wall's texture repeats every three strips,
// so the loop is seamless.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, frame, camera, mul, seg, easeInOut, BAND_H, DEG } from "./kit.js";
import { sample, alive, side, silDraw } from "./figsil.js";
import { Marks } from "./vec2d.js";

export const LOOP = 12.6;
const PER = 4.2;
export const KEY = PER + 2.9; // the key beat: the tool mid-strip, the tablet raised
const STRIP = 100 / 3;

export function robotics(band) {
  const W = band.W, H = BAND_H;
  const base0x = 0;
  const { vp, eye } = camera(W, H, { yaw: -36 * DEG, el: 8 * DEG, dist: 600, target: [base0x - 20, 82, -10] });
  const hw = (W / H) * 600 * Math.tan(11 * DEG);
  const wallZ = -70;
  band.upload("wall", new Mesh().box(0, 92, wallZ - 4, 1200, 184, 8));
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  band.upload("wheel", new Mesh().add(new Mesh().cyl(0, 0, 0, 1, 1, 24), M4.rx(90 * DEG)));
  const base = [base0x + 40, 0, 30];
  const yS = 104, L1 = 78, L2 = 66, LW = 14, PAD = 4;
  const Xw = base[0] - 70; // the strip the tool works (fixed in view; the wall moves)
  const Lx = Xw - STRIP / 2;
  const ik = (tx, ty, s = 0) => {
    const w = [tx, ty, wallZ + PAD + LW + s];
    const dx = w[0] - base[0], dz = w[2] - base[2];
    const yaw = Math.atan2(dx, -dz);
    const r = Math.hypot(dx, dz), h = w[1] - yS;
    const d = clamp(Math.hypot(r, h), 10, L1 + L2 - 0.5);
    const el = -Math.acos(clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1));
    const sh = Math.atan2(h, r) - Math.atan2(L2 * Math.sin(el), L1 + L2 * Math.cos(el));
    return { yaw, sh, el };
  };
  const pose = (q) => {
    const f = [Math.sin(q.yaw), 0, -Math.cos(q.yaw)];
    const sh = [base[0], yS, base[2]];
    const e = [sh[0] + f[0] * L1 * Math.cos(q.sh), sh[1] + L1 * Math.sin(q.sh), sh[2] + f[2] * L1 * Math.cos(q.sh)];
    const a2 = q.sh + q.el;
    const w = [e[0] + f[0] * L2 * Math.cos(a2), e[1] + L2 * Math.sin(a2), e[2] + f[2] * L2 * Math.cos(a2)];
    return { sh, e, w, f, tool: [w[0], w[1], w[2] - LW] };
  };
  const lerpQ = (a, b, k) => ({ yaw: a.yaw + (b.yaw - a.yaw) * k, sh: a.sh + (b.sh - a.sh) * k, el: a.el + (b.el - a.el) * k });
  const park = ik(Xw + 10, 120, 30);
  const Y0 = 34, Y1 = 150;
  const workY = (tau) => Y0 + (Y1 - Y0) * easeInOut(seg(tau, 2.0, 3.7));

  // The person: upper body only, at the left, three-quarter from behind, turned toward the robot.
  const fig = { x: W * 0.1, y: H + 100 * 1.45, s: 1.45 };
  const HOLD = { y: 95, upper: true, x: 2, lean: 5, head: -28, handN: [30, 119], handF: [27, 115] };
  const TAP = { ...HOLD, handN: [33, 122] };
  const LOOK = { ...HOLD, head: 2 };
  const cycle = (o) => [[o, HOLD], [o + 0.2, TAP], [o + 0.4, HOLD], [o + 1.7, HOLD], [o + 2.1, LOOK], [o + 3.7, LOOK], [o + 4.2, HOLD]];
  const keys = [...cycle(0), ...cycle(PER).slice(1), ...cycle(2 * PER).slice(1)];
  const poseKeys = [[0, HOLD], [0.4, TAP], [0.8, HOLD], [2.0, LOOK], [4.2, LOOK], [5.2, HOLD], [6, HOLD]];
  // The tablet, in the figure's local cm: a flat rectangle held at chest height, seen at an angle.
  const TL = (x, y) => [fig.x + x * fig.s, fig.y - y * fig.s];
  const tablet = (tap) => {
    const m = new Marks();
    const c = [36, 121], wv = 13, hv = 8.5, sk = 0.22; // half-sizes; the skew suggests its angle
    const P = (u, v) => TL(c[0] + u * wv + v * hv * sk, c[1] + v * hv - u * wv * 0.12);
    m.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), 0.9); // the body
    m.quad(P(-0.88, -0.8), P(0.88, -0.8), P(0.88, 0.8), P(-0.88, 0.8), 0.18); // the screen, dark
    // The control layout: three cells (the strips: two done, one current), a bar, the go control.
    for (let i = 0; i < 3; i++) {
      const u0 = -0.72 + i * 0.36;
      m.quad(P(u0, 0.05), P(u0 + 0.26, 0.05), P(u0 + 0.26, 0.6), P(u0, 0.6), i < 2 ? 0.75 : 0.45);
    }
    m.quad(P(-0.72, -0.55), P(0.2, -0.55), P(0.2, -0.32), P(-0.72, -0.32), 0.6);
    const g = P(0.62, -0.25);
    m.circle(g, 2.6 + tap * 0.8, 0.85 + 0.15 * tap, 1); // the active control, in the Robotics accent
    return m;
  };

  return {
    loop: LOOP,
    key: KEY,
    poseLoop: 6,
    frame(t, { reveal = null, columns = null, pose: poseT = null } = {}) {
      const figure = side(poseT === null ? alive(sample(keys, t), t, LOOP) : alive(sample(poseKeys, poseT), poseT, 6));
      const tapT = poseT !== null ? poseT : ((t % PER) + PER) % PER;
      if (poseT !== null) t = KEY;
      const c = Math.floor(t / PER), tau = t - c * PER;
      const pan = STRIP * easeInOut(seg(tau, 0.4, 1.6));
      // The finished wall: everything right of the current strip, plus the strip as far as the tool has been.
      const fin = [];
      if (tau < 1.6) fin.push([Lx + pan, 9999, -10, 220]);
      else {
        fin.push([Lx + STRIP, 9999, -10, 220]);
        fin.push([Lx, Lx + STRIP, -10, tau >= 3.7 ? 220 : tau >= 2.0 ? workY(tau) + 12 : -10]);
      }
      let q = park, contact = false;
      if (tau >= 1.6 && tau < 2.0) q = lerpQ(park, ik(Xw, Y0, 0), easeInOut(seg(tau, 1.6, 2.0)));
      else if (tau >= 2.0 && tau < 3.7) {
        q = ik(Xw, workY(tau));
        contact = true;
      } else if (tau >= 3.7) q = lerpQ(ik(Xw, Y1, 12), park, easeInOut(seg(tau, 3.85, 4.2)));
      const draws = [];
      draws.push({ mesh: "wall", tone: 0.15, amb: 0.9, rough: true, fin, period: 100, roughOff: c * STRIP + pan, weight: 0.5 });
      // The robot: clean planes, lit by face only (no contour term, so no swoosh).
      const D = (mesh, m, v, amb = 0.72) => draws.push({ mesh, tone: v, amb, m, weight: 0.5, rim: 0 });
      D("unit", mul(M4.T(base[0], 20, base[2]), S(64, 22, 44)), 0.62); // the base
      D("unit", mul(M4.T(base[0], 32, base[2]), S(56, 3, 38)), 0.8); // its top plate
      for (const [dx, dz] of [[-22, 23], [22, 23]]) D("wheel", mul(M4.T(base[0] + dx, 10, base[2] + dz), S(10, 10, 6)), 0.5, 0.6);
      D("unit", mul(M4.T(base[0], (34 + yS) / 2, base[2]), M4.ry(-q.yaw), S(14, yS - 34, 14)), 0.7); // the column
      D("unit", mul(M4.T(base[0], yS + 9, base[2]), M4.ry(-q.yaw), S(6, 4, 6)), 0.9, 1); // the status light's housing
      const P = pose(q);
      const link = (a, b, w, v) => D("unit", mul(frame(V.lerp(a, b, 0.5), V.sub(b, a), [P.f[2], 0, -P.f[0]]), S(w, V.len(V.sub(b, a)) + w * 0.6, w)), v);
      link(P.sh, P.e, 11, 0.78);
      link(P.e, P.w, 9, 0.78);
      link(P.w, [P.tool[0], P.tool[1], P.tool[2] + PAD], 6, 0.85);
      D("unit", mul(M4.T(P.tool[0], P.tool[1], P.tool[2] + PAD / 2), S(STRIP - 4, 22, PAD)), 1, 0.9); // the tool head
      draws.push({ mesh: "unit", m: mul(M4.T(base[0], yS + 12, base[2]), S(3, 2, 3)), tone: 1, amb: 1, accent: 1, weight: 0.5 }); // the status light
      const tap = tapT < 0.5 ? clamp(1 - Math.abs(tapT - 0.25) / 0.25, 0, 1) : 0;
      const overlays = [silDraw(figure.caps, { screen: fig, vp, W }), tablet(tap).draw()];
      const labels = [{ text: "Concept", x: W - (W < 700 ? 16 : 24), y: H - 16, align: "right" }];
      return { vp, eye, draws, overlays, labels, columns, reveal, light: [-0.55, 0.6, 0.6] };
    },
  };
}
