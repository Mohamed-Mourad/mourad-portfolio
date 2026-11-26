// Labs: the person at a workbench, a drone floating over it. The hand pulls it apart and turns it;
// the parts nearest the hand lift and name themselves.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, camera, halfWidth, seg, easeOut, crit, cs, mul, BAND_H, DEG } from "./kit.js";
import { Figure } from "./figure.js";

const PROJECTED = { weight: 0.22, rim: 0.12, amb: 0.55 }; // the work draws lighter than the person (prompt 08)

function droneParts() {
  const parts = [];
  const add = (key, kind, mesh, dir, order) => parts.push({ key, kind, mesh, dir, order });
  // Frame: a centre plate and four arms on the diagonals.
  const fr = new Mesh().box(0, 0, 0, 24, 4, 24);
  for (let i = 0; i < 4; i++) fr.add(new Mesh().box(19, 0, 0, 30, 3.2, 5.2), M4.ry((45 + 90 * i) * DEG));
  add("frame", "frame", fr, [0, 0, 0], 0);
  for (let i = 0; i < 4; i++) {
    const a = (45 + 90 * i) * DEG, x = Math.cos(a) * 34, z = -Math.sin(a) * 34;
    const radial = [Math.cos(a), 0, -Math.sin(a)];
    add(`motor${i}`, "motor", new Mesh().cyl(x, 5, z, 5.6, 8, 18).cyl(x, 9.6, z, 2, 1.4, 10), V.add([0, 17, 0], V.mul(radial, 7)), 1 + i * 0.12);
    const prop = new Mesh().cyl(0, 0.6, 0, 2.2, 2.2, 10).box(0, 0.6, 0, 22, 1.4, 4.2);
    add(`prop${i}`, "propeller", new Mesh().add(prop, mul(M4.T(x, 12, z), M4.ry((20 + 55 * i) * DEG))), V.add([0, 36, 0], V.mul(radial, 4)), 2 + i * 0.12);
    // The rotor disc: what a drone's propeller looks like spinning, and what makes the X read as a drone.
    add(`disc${i}`, "propeller", new Mesh().cyl(x, 12, z, 14, 0.6, 28).add(new Mesh().lathe([[-1.6, 14.6], [1.6, 14.6]], { segs: 32 }), M4.T(x, 12, z)), V.add([0, 36, 0], V.mul(radial, 4)), 2 + i * 0.12);
  }
  add("fc", "flight controller", new Mesh().box(0, 3.4, 0, 18, 1.6, 18).box(0, 5, 0, 7, 1.8, 7).box(-6, 5, 6, 3, 1.6, 3), [0, 14, 0], 3);
  add("battery", "battery", new Mesh().box(0, 11.5, 0, 27, 9, 13), [0, 32, 0], 3.3);
  add("camera", "camera", new Mesh().box(0, -1, 15, 9, 8, 7).add(new Mesh().cyl(0, 0, 0, 2.7, 4, 14), mul(M4.T(0, -1, 20), M4.rx(90 * DEG))), [0, -6, 20], 3.6);
  return parts;
}

export function labs(band) {
  const W = band.W, hw = halfWidth(W);
  const home = -hw + 50;
  const fig = new Figure(band, { home, z: -14, lane: [home - 4, home + 44], restYaw: 64 * DEG });
  const { vp, eye } = camera(W, BAND_H);
  // The bench: a top and four legs, solid like the person.
  const bx0 = home + 24, bx1 = Math.min(hw - 14, bx0 + 236), bz = -10, top = 86;
  const bench = new Mesh().box((bx0 + bx1) / 2, top - 2.5, bz, bx1 - bx0, 5, 52);
  for (const x of [bx0 + 6, bx1 - 6]) for (const z of [bz - 20, bz + 20]) bench.box(x, (top - 5) / 2, z, 4.5, top - 5, 4.5);
  bench.box((bx0 + bx1) / 2, 22, bz - 20, bx1 - bx0 - 12, 3.5, 3.5);
  band.upload("bench", bench);
  const parts = droneParts();
  for (const p of parts) band.upload(`d:${p.key}`, p.mesh);
  const D = [bx0 + (bx1 - bx0) * 0.55, 136, 4];
  const SCALE = 1.0, TILT = 80 * DEG;
  const state = { explode: cs(0), yaw: cs(24 * DEG), lift: parts.map(() => cs(0)), restExplode: 0 };
  const droneM = (yaw) => mul(M4.T(...D), M4.rx(TILT), M4.ry(yaw), S(SCALE));
  const centre = band.toScreen(vp, D);
  const handZ = 16;
  let last = { draws: [], labels: [] };

  // The demonstration (build): the same hand, driven by a scripted cursor in band px.
  const demo = [
    [1.9, null],
    [1.95, band.toScreen(vp, [home + 40, 118, handZ])],
    [2.45, [centre[0] - 34, centre[1] + 6]],
    [3.05, [centre[0] + 12, centre[1] - 10]],
    [3.55, [centre[0] + 30, centre[1] + 4]],
    [3.95, [centre[0] + 30, centre[1] + 4]],
    [4.0, null],
  ];

  return {
    figure: fig,
    demo,
    update(dt, { t, pointer, reduced }) {
      const target = pointer ? band.toPlane(vp, pointer[0], clamp(pointer[1], 8, BAND_H - 8), handZ) : null;
      fig.update(dt, { target, reduced });
      // The work answers the hand (the filtered target: where the hand is, or where it points).
      const H = target ? fig.hand.map((s) => s.x) : null;
      const hs = H ? band.toScreen(vp, H) : null;
      const near = hs ? Math.hypot(hs[0] - centre[0], hs[1] - centre[1]) : 1e9;
      if (t > 3.0) state.restExplode = 0.18;
      const exT = hs ? clamp(1.25 - near / 120, state.restExplode, 1) : state.restExplode;
      const yawT = 24 * DEG + (hs ? clamp((hs[0] - centre[0]) / 60, -1, 1) * 38 * DEG : 0);
      const w = hs ? 14 : 7;
      if (reduced) {
        state.explode.x = exT;
        state.yaw.x = yawT;
      } else {
        crit(state.explode, exT, w > 7 ? 9 : 7, dt);
        crit(state.yaw, yawT, w > 7 ? 9 : 7, dt);
      }
      const M = droneM(state.yaw.x);
      const e = state.explode.x;
      const labels = [];
      const scored = parts.map((p, i) => {
        const c = M4.apply3(M, V.add(partCentre(p), V.mul(p.dir, e)));
        const s = band.toScreen(vp, c);
        const d = hs ? Math.hypot(s[0] - hs[0], s[1] - hs[1]) : 1e9;
        return { i, s, d };
      });
      const ranked = [...scored].sort((a, b) => a.d - b.d);
      const draws = [];
      // Build: the bench and the person engrave from the light (0.4–1.3), the drone's parts arrive 0.9–1.8.
      const front = easeOut(seg(t, 0, 0.6));
      const benchC = band.toScreen(vp, [(bx0 + bx1) / 2, top, bz]);
      const reveal = t < 1.3 ? { x: band.nearestStem(benchC[0]), r: easeOut(seg(t, 0.4, 1.3)) * W, front: front * BAND_H } : null;
      draws.push({ mesh: "bench", tone: 0.2, amb: 0.7, rim: 0.32, weight: 0.5, reveal });
      for (const d of fig.draws({ reveal })) draws.push(d);
      parts.forEach((p, i) => {
        const k = easeOut(seg(t, 0.9 + p.order * 0.22, 1.25 + p.order * 0.22));
        if (k <= 0) return;
        const r = ranked.findIndex((x) => x.i === i);
        const near = hs ? Math.exp(-Math.pow(scored[i].d / 26, 2)) : 0;
        const liftT = r < 2 ? near : 0;
        if (reduced) state.lift[i].x = liftT;
        else crit(state.lift[i], liftT, 14, dt);
        const L = state.lift[i].x;
        const off = V.add(V.mul(p.dir, e), V.mul(V.norm(V.add(p.dir, [0, 1, 0])), L * 9));
        const arrive = (1 - k) * 18;
        const m = mul(M, M4.T(off[0], off[1] + arrive, off[2]));
        const tone = { frame: 0.62, battery: 0.66, fc: 0.8, camera: 0.74 }[p.key] ?? (p.key.startsWith("disc") ? 0.4 : p.kind === "propeller" ? 0.92 : 0.8);
        draws.push({ mesh: `d:${p.key}`, m, tone: tone * Math.min(1, k * 1.6) * (1 + L * 0.25), accent: L * 0.35, ...PROJECTED });
        const c = band.toScreen(vp, M4.apply3(m, partCentre(p)));
        if (L > 0.35 && labels.length < 2 && !labels.some((l) => l.text === p.kind || Math.abs(l.y - (c[1] - 14)) < 16)) {
          labels.push({ text: p.kind, x: c[0], y: c[1] - 14, alpha: clamp((L - 0.35) / 0.4, 0, 1) });
        }
      });
      last = { vp, eye, draws, labels, columns: { front, alpha: 1 - seg(t, 1.4, 2.0) }, light: [0.4, 0.8, 0.55] };
    },
    frame: () => last,
  };
}

function partCentre(p) {
  if (p._c) return p._c;
  const a = p.mesh.p;
  let x = 0, y = 0, z = 0;
  const n = a.length / 3;
  for (let i = 0; i < a.length; i += 3) (x += a[i]), (y += a[i + 1]), (z += a[i + 2]);
  return (p._c = [x / n, y / n, z / n]);
}
