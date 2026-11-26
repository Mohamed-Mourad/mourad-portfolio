// Robotics: the concept finishing robot works a wall from rough to finished (09). With the person
// (variant "person"), they stand beside the wall and point; the robot plans its pad to the spot.
// Without (variant "solo"), the cursor marks the spot, as in 09. The planner here is the
// prototype's: retract, joint-space transit, approach, with no collision checks (09 §8 is the build's).
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, frame, camera, halfWidth, seg, easeOut, crit, cs, mul, BAND_H, DEG } from "./kit.js";
import { Figure } from "./figure.js";

const sstep = (x) => {
  x = clamp(x, 0, 1);
  return x * x * (3 - 2 * x);
};

export function robotics(band, { variant = "person" } = {}) {
  const W = band.W, hw = halfWidth(W);
  const withPerson = variant === "person";
  const home = -hw + 40;
  const fig = withPerson ? new Figure(band, { home, z: 8, lane: [home - 4, home + 30], restYaw: 70 * DEG }) : null;
  const { vp, eye } = camera(W, BAND_H, { yaw: -28 * DEG, el: 10 * DEG, target: [0, 80, 0] });
  const wallZ = -70;
  const cx = -hw + (withPerson ? 0.7 : 0.62) * 2 * hw;
  const wl = withPerson ? -hw + 96 : -hw + 18, wr = cx + 26;
  band.upload("wall", new Mesh().box((wl + wr) / 2, 100, wallZ - 4, wr - wl, 200, 8));
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  band.upload("cylY", new Mesh().cyl(0, 0, 0, 1, 1, 24));
  band.upload("ring", new Mesh().add(new Mesh().cyl(0, 0, 0, 1, 1, 28), M4.rx(90 * DEG)));
  const base = [cx, 0, 26];
  const yS = 96, L1 = 84, L2 = 72, LW = 16, PAD = 4;
  const ik = (tx, ty, s = 0) => {
    const wr2 = [tx, ty, wallZ + PAD + LW + s];
    const dx = wr2[0] - base[0], dz = wr2[2] - base[2];
    const yaw = Math.atan2(dx, -dz);
    const r = Math.hypot(dx, dz), h = wr2[1] - yS;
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
  const stripW = 26, x1 = base[0] - 84;
  const passes = [
    { x: x1, from: 34, to: 176, t0: 1.7, t1: 2.5 },
    { x: x1 + stripW, from: 176, to: 34, t0: 2.65, t1: 3.45 },
    { x: x1 + 2 * stripW, from: 34, to: 176, t0: 3.6, t1: 4.4 },
  ];
  const parkPt = [base[0] - 34, 122, 22];
  const park = ik(...parkPt);
  const worked = { x0: wl + (withPerson ? 40 : 22), x1: wr - 16, y0: 30, y1: 180 };
  // Planner state (hover): a queue of moves from the current pose.
  const P = { q: park, cart: { x: parkPt[0], y: parkPt[1], s: parkPt[2] }, queue: [], target: null, pending: null, rest: 0, contact: 0, hoverFin: [] };
  const plan = (to) => {
    const from = P.cart;
    const q0 = P.q;
    const mv = [];
    if (from.s < 11.9) mv.push({ kind: "cart", a: { ...from }, b: { ...from, s: 12 }, dur: 0.14 });
    const qa = ik(from.x, from.y, 12);
    const qb = to ? ik(to[0], to[1], 12) : park;
    const dq = Math.max(Math.abs(qb.yaw - (from.s < 11.9 ? qa : q0).yaw) / (90 * DEG), Math.abs(qb.sh - qa.sh) / (120 * DEG), Math.abs(qb.el - qa.el) / (120 * DEG));
    mv.push({ kind: "joint", a: from.s < 11.9 ? qa : q0, b: qb, dur: clamp(dq * 1.6, 0.22, 0.8), end: to ? { x: to[0], y: to[1], s: 12 } : { x: parkPt[0], y: parkPt[1], s: parkPt[2] } });
    if (to) mv.push({ kind: "cart", a: { x: to[0], y: to[1], s: 12 }, b: { x: to[0], y: to[1], s: 0 }, dur: 0.16, contact: true });
    P.queue = mv.map((m) => ({ ...m, k: 0 }));
    P.target = to;
    P.contact = 0;
  };
  const stepPlanner = (dt, reduced) => {
    if (reduced) {
      if (P.target) {
        P.q = ik(P.target[0], P.target[1], 0);
        P.cart = { x: P.target[0], y: P.target[1], s: 0 };
        P.contact = 1;
      } else {
        P.q = park;
        P.cart = { x: parkPt[0], y: parkPt[1], s: parkPt[2] };
      }
      P.queue = [];
      return;
    }
    let left = dt;
    while (left > 0 && P.queue.length) {
      const m = P.queue[0];
      const need = (1 - m.k) * m.dur;
      const use = Math.min(left, need);
      m.k += use / m.dur;
      left -= use;
      const e = sstep(m.k);
      if (m.kind === "cart") {
        P.cart = { x: m.a.x + (m.b.x - m.a.x) * e, y: m.a.y + (m.b.y - m.a.y) * e, s: m.a.s + (m.b.s - m.a.s) * e };
        P.q = ik(P.cart.x, P.cart.y, P.cart.s);
      } else {
        P.q = lerpQ(m.a, m.b, e);
        if (m.k >= 1) P.cart = m.end;
      }
      if (m.k >= 1 - 1e-6) P.queue.shift();
    }
    if (!P.queue.length && P.target) P.contact = Math.min(1, P.contact + dt / 0.6);
  };
  let last = { draws: [] };
  let started = false;
  const handZ = 44;
  const first = band.toScreen(vp, [passes[0].x, 60, wallZ]);
  const demo = withPerson
    ? [
        [1.3, null],
        [1.35, band.toScreen(vp, [home + 30, 118, handZ])],
        [1.75, [first[0], first[1]]],
        [2.25, [first[0], first[1] - 30]],
        [2.3, null],
      ]
    : [];

  return {
    figure: fig,
    demo,
    update(dt, { t, pointer, reduced, demoOnly }) {
      const fin = [];
      // 1. The build: three passes on the schedule (09 §5).
      let q = park, contact = false;
      const building = t < 4.9;
      if (building) {
        for (let i = 0; i < passes.length; i++) {
          const p = passes[i];
          if (t >= p.t1) fin.push([p.x - stripW / 2, p.x + stripW / 2, Math.min(p.from, p.to) - 12, Math.max(p.from, p.to) + 12]);
          else if (t >= p.t0) {
            const y = p.from + (p.to - p.from) * sstep(seg(t, p.t0, p.t1));
            q = ik(p.x, y);
            contact = true;
            fin.push([p.x - stripW / 2, p.x + stripW / 2, Math.min(p.from, y) - 12, Math.max(p.from, y) + 12]);
            break;
          } else if (t >= p.t0 - 0.15) {
            q = lerpQ(i ? ik(passes[i - 1].x, passes[i - 1].to, 10) : park, ik(p.x, p.from), sstep(seg(t, p.t0 - 0.15, p.t0)));
            break;
          }
        }
        if (t >= 4.4) q = lerpQ(ik(passes[2].x, passes[2].to, 10), park, sstep(seg(t, 4.4, 4.9)));
      } else for (const p of passes) fin.push([p.x - stripW / 2, p.x + stripW / 2, Math.min(p.from, p.to) - 12, Math.max(p.from, p.to) + 12]);
      // 2. Hover (after the build): the spot under the cursor on the wall, re-targeted after a 120 ms rest.
      let mark = null;
      if (!building && !demoOnly) {
        const spot = pointer ? band.toPlane(vp, pointer[0], clamp(pointer[1], 8, BAND_H - 8), wallZ) : null;
        const T = spot ? [clamp(spot[0], worked.x0, worked.x1), clamp(spot[1], worked.y0, worked.y1)] : null;
        if (T) mark = T;
        const changed = (T && (!P.pending || Math.hypot(T[0] - P.pending[0], T[1] - P.pending[1]) > 2)) || (!T && P.pending);
        if (changed) {
          P.pending = T;
          P.rest = 0;
        } else P.rest += dt;
        const due = reduced || P.rest >= 0.12 || !T;
        const differs = (T && (!P.target || Math.hypot(T[0] - P.target[0], T[1] - P.target[1]) > 2)) || (!T && P.target);
        if (due && differs) {
          if (P.target && P.contact > 0) P.hoverFin.push([P.target[0] - stripW / 2, P.target[0] + stripW / 2, P.target[1] - 30 * P.contact, P.target[1] + 12]);
          if (P.hoverFin.length > 9) P.hoverFin.shift();
          plan(T);
        }
        if (!started) {
          started = true;
          P.q = park;
        }
        stepPlanner(dt, reduced);
        q = P.q;
        contact = !!P.target && P.contact > 0;
        for (const f of P.hoverFin) fin.push(f);
        if (P.target && P.contact > 0) fin.push([P.target[0] - stripW / 2, P.target[0] + stripW / 2, P.target[1] - 30 * P.contact, P.target[1] + 12]);
      }
      // 3. The person points: their hand goes to the cursor (the same grammar as the other cards).
      if (fig) {
        const target = pointer ? band.toPlane(vp, pointer[0], clamp(pointer[1], 8, BAND_H - 8), handZ) : null;
        fig.update(dt, { target, reduced });
      }

      const draws = [];
      const front = easeOut(seg(t, 0, 0.6));
      const wc = band.toScreen(vp, [(wl + wr) / 2, 100, wallZ]);
      const reveal = t < 1.2 ? { x: band.nearestStem(wc[0]), r: easeOut(seg(t, 0.4, 1.2)) * W, front: front * BAND_H } : null;
      draws.push({ mesh: "wall", tone: 0.2, amb: 0.8, rough: true, fin, reveal, weight: 0.5 });
      if (fig) for (const d of fig.draws({ reveal })) draws.push(d);
      const rk = easeOut(seg(t, 0.8, 1.6));
      if (rk > 0) {
        const tone = (v) => Math.min(1, v * 1.45) * rk;
        const lift = M4.T(0, (1 - rk) * 18, 0);
        const D = (mesh, m, v, amb = 0.4) => draws.push({ mesh, tone: tone(v), amb, m: mul(lift, m), weight: 0.5, rim: 0.12 });
        D("unit", mul(M4.T(base[0], 22, base[2]), S(70, 20, 46)), 0.5);
        for (const [dx, dz] of [[-24, 24], [24, 24], [-24, -24], [24, -24]]) D("cylY", mul(M4.T(base[0] + dx, 9, base[2] + dz), M4.rx(90 * DEG), S(9, 8, 9)), 0.3);
        D("cylY", mul(M4.T(base[0], 36, base[2]), S(16, 8, 16)), 0.62);
        D("unit", mul(M4.T(base[0], 36 + (yS - 36) / 2, base[2]), M4.ry(-q.yaw), S(13, yS - 36, 13)), 0.55);
        const Pp = pose(q);
        const link = (a, b, w, v) => D("unit", mul(frame(V.lerp(a, b, 0.5), V.sub(b, a)), S(w, V.len(V.sub(b, a)), w)), v);
        link(Pp.sh, Pp.e, 11, 0.7);
        link(Pp.e, Pp.w, 9, 0.7);
        for (const j of [Pp.sh, Pp.e, Pp.w]) D("cylY", mul(M4.T(...j), M4.rz(Math.PI / 2), S(7.5, 13, 7.5)), 0.85);
        link(Pp.w, [Pp.tool[0], Pp.tool[1], Pp.tool[2] + PAD], 5, 0.8);
        D("unit", mul(M4.T(Pp.tool[0], Pp.tool[1], Pp.tool[2] + PAD / 2), S(stripW, 26, PAD)), contact ? 0.95 : 0.8);
      }
      if (mark) draws.push({ mesh: "ring", tone: 1, amb: 1, m: mul(M4.T(mark[0], mark[1], wallZ + 0.8), S(5.5, 5.5, 0.6)), accent: 0.5 });
      const labels = t > 1.6 ? [{ text: "Concept", x: W - (W < 700 ? 16 : 24), y: BAND_H - 16, align: "right" }] : [];
      last = { vp, eye, draws, labels, columns: { front, alpha: 1 - seg(t, 1.5, 2.1) }, light: [0.55, 0.7, 0.6] };
    },
    frame: () => last,
  };
}
