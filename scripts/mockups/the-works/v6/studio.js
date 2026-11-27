// Studio (prompt 09): the person stands with a wireframe screen floating in front of them. Loop
// (13.2 s): with a gesture, code appears out of thin air between their hands (code-shaped marks
// with real indentation and bracket structure, no words); a second gesture condenses it into a
// component (a card: an image block, two text bars, a button); they place it into the next empty
// slot of the wireframe, which fills. Three components, then the wireframe clears and starts over.
import { M4, clamp } from "./render/index.js";
import { Mesh, S, camera, halfWidth, mul, seg, easeOut, easeInOut, BAND_H, DEG } from "./kit.js";
import { sample, alive, side, silDraw } from "./figsil.js";

export const LOOP = 13.2;
const PER = 4.0;
export const KEY = PER + 3.22; // the key beat: the second component arriving in its slot

// The code: [indent, length, kind]; kind "open" ends with a bracket mark, "close" is a lone bracket.
const CODE = [
  [0, 15, "open"],
  [1, 19, ""],
  [1, 11, "open"],
  [2, 17, ""],
  [2, 12, ""],
  [1, 0, "close"],
  [0, 0, "close"],
];

export function studio(band) {
  const W = band.W, hw = halfWidth(W);
  const { vp, eye } = camera(W, BAND_H, { target: [0, 106, 0] }); // the props sit lower, at the cropped figure's hands
  const root = -hw + 46;
  const zf = 6;
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  // The wireframe: a frame, a header bar and three empty slots, all outlines (wireframe lines).
  const WF = { x: Math.min(root + 200, hw - 92), y: 124, z: -14, w: 168, h: 104 };
  const wfM = mul(M4.T(WF.x, WF.y, WF.z), M4.ry(-10 * DEG));
  const slots = [-56, 0, 56].map((x) => ({ x, y: -10, w: 46, h: 60 }));
  const outline = (m, w, h, th) => m.box(0, h / 2, 0, w, th, 0.6).box(0, -h / 2, 0, w, th, 0.6).box(-w / 2, 0, 0, th, h, 0.6).box(w / 2, 0, 0, th, h, 0.6);
  const wf = outline(new Mesh(), WF.w, WF.h, 1.6);
  const head = outline(new Mesh(), WF.w - 16, 12, 1.2);
  band.upload("wf", wf);
  band.upload("wfhead", new Mesh().add(head, M4.T(0, WF.h / 2 - 12, 0)));
  band.upload("slot", outline(new Mesh(), 46, 60, 1.1));
  // The component: a card with an image block (and a sun mark), two text bars, a button.
  const card = (m) => m.rrect(0, 0, 0, 46, 60, 4, 1);
  band.upload("card", card(new Mesh()));
  band.upload("cimg", new Mesh().rrect(0, 11, 0.8, 38, 26, 2.5, 0.6));
  band.upload("csun", new Mesh().rrect(9, 17, 1.3, 7, 7, 3.5, 0.6).box(-6, 6, 1.3, 20, 4, 0.6));
  band.upload("ctext", new Mesh().box(-5, -8.5, 0.8, 28, 3.6, 0.6).box(-9, -14, 0.8, 20, 3.6, 0.6));
  band.upload("cbtn", new Mesh().rrect(-7, -23, 0.8, 20, 7, 3.5, 0.6));

  // The person: standing, facing right. Hand targets are wrists, local cm.
  // The person (prompt 11): a clear silhouette, standing side-on, the arm stretched toward the code.
  const REST = { y: 95, upper: true, aN: 6, eN: 10, aF: 2, eF: 8, head: 2 };
  const OPEN = { y: 95, upper: true, lean: 4, head: 4, handN: [40, 147], handF: [36, 109] };
  const SPREAD = { ...OPEN, handN: [42, 151], handF: [38, 104] };
  const SQUEEZE = { y: 95, upper: true, lean: 6, head: 2, handN: [45, 133], handF: [43, 123] };
  const PUSH = { y: 95, upper: true, lean: 9, head: 6, handN: [56, 140], handF: [30, 118] };
  const REST2 = { ...REST, handN: [20, 72], handF: [16, 74] };
  const cycle = (o) => [
    [o + 0.0, REST],
    [o + 0.7, OPEN],
    [o + 1.9, SPREAD],
    [o + 2.35, SQUEEZE],
    [o + 2.9, PUSH],
    [o + 3.3, PUSH],
    [o + 4.0, REST],
  ];
  const keys = [...cycle(0), ...cycle(PER).slice(1), ...cycle(2 * PER).slice(1), [LOOP, REST]];

  // The code panel, between the hands (local to the person), and where components land.
  // Prompt 12: upper body only, cut at the waist by the band's foot, at 1.6 px per cm.
  const fig = { x: W * 0.12, y: BAND_H + 94 * 1.5, s: 1.5 };
  const codeAt = band.toPlane(vp, fig.x + 80 * fig.s, fig.y - 129 * fig.s, zf + 4);
  const slotWorld = (i) => M4.apply3(wfM, [slots[i].x, slots[i].y, 1.2]);

  return {
    loop: LOOP,
    key: KEY,
    poseLoop: 6,
    frame(t, { reveal = null, columns = null, pose: poseT = null } = {}) {
      const poseKeys = [[0, REST], [1.2, OPEN], [2.3, SPREAD], [3.2, PUSH], [4.6, PUSH], [6, REST]];
      const figure = side(poseT === null ? alive(sample(keys, t), t, LOOP) : alive(sample(poseKeys, poseT), poseT, 6));
      if (poseT !== null) t = PER + 1.6; // the props: the code fully out between the hands
      const draws = [];
      const PJ = { weight: 0.22, amb: 0.85 }; // projected: thinner, brighter lines
      draws.push({ mesh: "wf", m: wfM, tone: 0.62, ...PJ });
      draws.push({ mesh: "wfhead", m: wfM, tone: 0.5, ...PJ });
      const clear = seg(t, 12.1, 12.9); // the wireframe clears at the end of the loop
      slots.forEach((s, i) => {
        const placed = i * PER + 3.3;
        const filled = t >= placed ? 1 - clear : 0;
        if (filled < 0.98) draws.push({ mesh: "slot", m: mul(wfM, M4.T(s.x, s.y, 0.8)), tone: 0.5, ...PJ });
        if (filled > 0) {
          const flash = t < placed + 0.35 ? 1 - (t - placed) / 0.35 : 0;
          cardDraws(draws, mul(wfM, M4.T(s.x, s.y, 1)), filled, flash);
        }
      });
      // The component being made this cycle.
      const c = Math.floor(t / PER), ct = t - c * PER;
      if (c < 3) {
        // Code appears line by line between the hands (0.75–1.9 s), then condenses (2.0–2.5 s).
        const lines = clamp((ct - 0.75) / 1.1, 0, 1) * CODE.length;
        const condense = seg(ct, 2.0, 2.5);
        if (ct > 0.7 && condense < 1) {
          const M = mul(M4.T(...codeAt), M4.ry(-10 * DEG), S(1.9 * (1 - condense * 0.6), 1.9 * (1 - condense * 0.75), 1));
          let open = 0;
          CODE.forEach(([ind, len, kind], i) => {
            const vis = clamp(lines - i, 0, 1);
            if (vis <= 0) return;
            const y = 15 - i * 5.2, x = -22 + ind * 6;
            const tone = 0.86 * vis * (1 - condense * 0.5);
            if (kind === "close") draws.push(bar(M, x, y, 3, tone, 0.35));
            else {
              draws.push(bar(M, x, y, len * vis, tone, 0));
              if (kind === "open" && vis >= 1) draws.push(bar(M, x + len + 1.6, y, 3, tone, 0.35));
            }
            open += kind === "open" ? 1 : kind === "close" ? -1 : 0;
          });
        }
        // The card forms (2.2–2.6 s) and flies to its slot (2.75–3.3 s).
        const form = seg(ct, 2.2, 2.6);
        if (form > 0 && ct < 3.3) {
          const fly = easeInOut(seg(ct, 2.75, 3.3));
          const a = codeAt, b = slotWorld(c);
          const p = [a[0] + (b[0] - a[0]) * fly, a[1] + (b[1] - a[1]) * fly + Math.sin(Math.PI * fly) * 10, a[2] + (b[2] - a[2]) * fly];
          const s = 0.55 + 0.45 * fly;
          cardDraws(draws, mul(M4.T(...p), M4.ry(-10 * DEG), S(s * form, s * form, 1)), 1, 0.2 * (1 - fly));
        }
      }
      const overlays = [silDraw(figure.caps, { screen: fig, vp, W })];
      return { vp, eye, draws, overlays, labels: [], columns, reveal, light: [0.35, 0.6, 0.9] };
    },
  };
}

function bar(M, x, y, w, tone, accent) {
  return { mesh: "unit", m: mul(M, M4.T(x + w / 2, y, 0), S(Math.max(0.1, w), 3.2, 0.6)), tone, accent, weight: 0.22, amb: 0.9 };
}
function cardDraws(draws, M, k, flash) {
  const PJ = { weight: 0.22, amb: 0.85 };
  draws.push({ mesh: "card", m: M, tone: 0.2 * k, ...PJ });
  draws.push({ mesh: "cimg", m: M, tone: 0.5 * k, ...PJ, accent: flash * 0.5 });
  draws.push({ mesh: "csun", m: M, tone: 0.9 * k, ...PJ });
  draws.push({ mesh: "ctext", m: M, tone: 0.78 * k, ...PJ });
  draws.push({ mesh: "cbtn", m: M, tone: 0.92 * k, ...PJ, accent: 0.25 + flash * 0.5 });
}
