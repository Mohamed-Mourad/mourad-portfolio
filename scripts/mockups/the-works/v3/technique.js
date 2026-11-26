// The technique test (prompt 09: "choose with evidence"): the same 4 s gesture (reach out and up,
// hold, return) at card size, three ways:
//   0 · 2D authored silhouette, morphing (figure2d.js, chosen)
//   1 · the v2 3D figure: rigid capsules on a skeleton, IK (v2/figure.js)
//   2 · the v2 3D figure softened: no contour, lower tone
import { M4, clamp } from "./render/index.js";
import { camera, halfWidth, BAND_H, DEG } from "./kit.js";
import { sample, solve, alive, figureDraw } from "./figure2d.js";
import { Figure } from "./v2/figure.js";

const LOOP = 4;
export function technique(band, which) {
  const W = band.W, hw = halfWidth(W);
  const { vp, eye } = camera(W, BAND_H);
  const root = -hw + 120;
  const REST = { y: 95, aN: 6, eN: 10, aF: 2, eF: 8, head: 2 };
  const REACH = { y: 95, lean: 8, head: 8, handN: [56, 140], aF: 10, eF: 20 };
  const keys = [[0, REST], [1.2, REACH], [2.4, REACH], [3.6, REST], [4, REST]];
  const fig = which > 0 ? new Figure(band, { home: root, z: 0, lane: [root - 4, root + 40], restYaw: 62 * DEG }) : null;
  const name = ["2D silhouette, morphing (chosen)", "v2: 3D rigid segments + IK", "v2 softened: no contour, low tone"][which];
  let last = -1;
  return {
    loop: LOOP,
    key: 1.8,
    frame(t) {
      const pose = alive(sample(keys, t), t, LOOP);
      const J = solve(pose);
      const draws = [];
      if (which === 0) draws.push(figureDraw(J, { o: [root, 0, 0], tone: 0.4 }));
      else {
        // The 3D figure follows the 2D figure's hand, so both make the same gesture.
        const reaching = clamp((pose.handN_w ?? 0), 0, 1) > 0.02;
        const target = reaching ? [root + J.n.M[0], J.n.M[1], 14] : null;
        const dt = last < 0 ? 1 / 60 : ((t - last + LOOP) % LOOP) || 1 / 60;
        last = t;
        fig.update(Math.min(dt, 0.1), { target, reduced: false });
        for (const d of fig.draws(which === 2 ? { tone: 0.4, rim: 0 } : {})) draws.push(d);
      }
      return { vp, eye, draws, labels: [{ text: name, x: 12, y: 24, align: "left" }], light: [0.35, 0.8, 0.6] };
    },
  };
}
