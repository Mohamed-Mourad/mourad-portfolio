// Labs, v6 (prompt 12): the main subject is the laptop's screen, large and near the centre of the
// band, open and angled so we look at it past the person's shoulder. The person sits with their
// back to us at the left foreground, head and shoulders above the bench's edge, cut by it (no
// chair, no legs). A small single-board computer sits on the bench beside the laptop, with a pin
// header, a status LED and three jumper wires to the laptop's side. The bench is a top surface with
// an edge, running out of the frame. Loop (12 s): plug the third wire on; the LED comes on; the
// screen comes alive (a terminal block scrolling, a column of 0s and 1s, a progress bar to done);
// lean back; unplug; again.
import { M4, clamp, ray } from "./render/index.js";
import { Mesh, V, S, camera, mul, seg, BAND_H, DEG } from "./kit.js";
import { sample, alive, back, silDraw } from "./figsil.js";
import { Marks } from "./vec2d.js";

export const LOOP = 12;
export const KEY = 3.4; // the key beat: the third wire just plugged, the screen alive

const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function labs(band) {
  const W = band.W, H = BAND_H;
  const { vp, eye } = camera(W, H, { dist: 200, el: 15 * DEG, yaw: -8 * DEG, target: [6, 90, -14] });
  const top = 76; // the bench top
  /** The world point on the bench top under a band pixel. */
  const onBench = (x, y) => {
    const [A, B] = ray(vp, x, y, W, H);
    const k = (top - A[1]) / (B[1] - A[1]);
    return [A[0] + (B[0] - A[0]) * k, top, A[2] + (B[2] - A[2]) * k];
  };
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  // The bench: one top with an edge, running out of the frame on both sides and at the back.
  const front = onBench(W / 2, H * 0.74)[2];
  band.upload("bench", new Mesh().box(0, top - 2, front - 60, 800, 4, 120));
  // The laptop, large: its screen is the main subject.
  const L0 = onBench(W * 0.66, H * 0.64);
  const G = mul(M4.T(L0[0], top, L0[2]), M4.ry(-16 * DEG), S(1.15));
  band.upload("lbase", new Mesh().box(0, 1, 0, 52, 2, 34).box(0, 2.1, 5, 44, 0.3, 18));
  const Sm = mul(G, M4.T(0, 2, -17), M4.rx(-12 * DEG));
  band.upload("lscreen", new Mesh().box(0, 17, -0.6, 52, 34, 1.2));
  const sp = (x, y) => band.toScreen(vp, M4.apply3(Sm, [x, y, 0.2])); // a point on the screen's face, in band px
  // The board, beside the laptop and nearer to us: a plate, a chip, a pin header, a status LED.
  const B0 = onBench(W * 0.44, H * 0.8);
  const BM = mul(M4.T(B0[0], top, B0[2]), M4.ry(-10 * DEG), S(1.5));
  band.upload("board", new Mesh().box(0, 0.6, 0, 17, 1.2, 11));
  band.upload("chip", new Mesh().box(1.5, 1.7, 1, 5, 1, 5));
  band.upload("header", new Mesh().box(-0.5, 2.0, -4, 13, 1.6, 1.8));
  band.upload("ports", new Mesh().box(7.6, 2.2, 1.5, 2.6, 3, 4.5));
  band.upload("led", new Mesh().box(-6.6, 1.7, 3.8, 1.4, 1.0, 1.4));
  const pins = [-3, 0.5, 4].map((x) => band.toScreen(vp, M4.apply3(BM, [x, 2.9, -4])));
  const port = (i) => band.toScreen(vp, M4.apply3(G, [-26, 1.2, -6 + i * 4]));

  // The person: seated, back to us, at the left foreground; cut at the bench's front edge.
  const edgeY = band.toScreen(vp, [0, top, front])[1];
  const fig = { x: W * 0.19, y: edgeY + 78 * 1.7, s: 1.7 }; // local y 0 is 78 cm under the bench edge
  const toL = ([x, y]) => [(x - fig.x) / fig.s, (fig.y - y) / fig.s];
  const pinL = toL(pins[2]), liftL = toL([pins[2][0] - 4, pins[2][1] - 16]);
  const wrist = (T) => [T[0] - 5, T[1] + 2];
  const REST_R = [19, 54], REST_L = [-19, 54];
  const REACH = { lean: 6, drop: 0, armR: wrist(liftL), armL: REST_L };
  const PLUG = { lean: 7, drop: 0, armR: wrist(pinL), armL: REST_L };
  const HOLD = { ...PLUG, lean: 5 };
  const WATCH = { lean: 2, drop: 0, armR: REST_R, armL: REST_L };
  const BACK = { lean: -2, drop: 3, armR: [18, 51], armL: [-18, 51] };
  const keys = [[0, REACH], [0.7, PLUG], [1.2, PLUG], [2.0, HOLD], [4.4, HOLD], [5.2, WATCH], [7.8, WATCH], [8.6, BACK], [9.8, BACK], [10.6, REACH], [11.3, REACH], [12, REACH]];
  const poseKeys = [[0, WATCH], [1.4, REACH], [2.1, PLUG], [3.6, HOLD], [4.8, WATCH], [6, WATCH]];
  const plugged = (t) => t >= 0.65 && t < 10.5;

  /** The screen, as crisp marks (band px): idle, waking, alive, done, sleeping. */
  function screen(t) {
    const m = new Marks();
    const on = seg(t, 1.0, 1.4) * (1 - seg(t, 10.4, 11.0));
    const q = (x, y, w, h, I, acc = 0) => m.quad(sp(x, y), sp(x + w, y), sp(x + w, y + h), sp(x, y + h), I, acc);
    if (on < 0.05) {
      if (Math.floor(t * 2.5) % 2 === 0) q(-22.5, 28.5, 1.6, 2.4, 0.8);
      return m;
    }
    // The terminal block: lines of code-shaped marks, scrolling up while it works.
    const scroll = clamp((t - 1.4) / (7.8 - 1.4), 0, 1) * 26;
    const first = Math.floor(scroll), frac = scroll - first, pitch = 3.3;
    for (let r = 0; r < 8; r++) {
      const line = first + r, y = 28.6 - (r - frac) * pitch;
      if (y < 9.5 || y > 29) continue;
      const fade = clamp((y - 9.5) / 2, 0, 1) * clamp((29.2 - y) / 1.2, 0, 1);
      const ind = [0, 1, 2, 2, 1, 2, 1, 0][line % 8] * 2.4;
      q(-22.5, y, 1.2, 1.5, 0.75 * on * fade); // the prompt mark
      q(-20 + ind, y, Math.min(4 + hash(line) * 15, 25 - ind), 1.5, 0.9 * on * fade);
    }
    // A column of 0s and 1s, flipping while it works.
    const live = t > 1.6 && t < 7.8, tick = Math.floor(t * 5);
    for (let r = 0; r < 6; r++) {
      const y = 27.4 - r * 3.3, one = hash(r * 7 + 3, live ? tick : 99) > 0.5;
      if (one) m.stroke([sp(14, y), sp(14, y + 2.2)], 1.3, 0.92 * on);
      else {
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          pts.push(sp(14 + Math.cos(a) * 0.75, y + 1.1 + Math.sin(a) * 1.1));
        }
        m.stroke(pts, 1.1, 0.82 * on);
      }
    }
    // The progress bar: an outline filling to done (Labs Blue: the accent on purpose).
    const p = clamp((t - 2.0) / (7.6 - 2.0), 0, 1), done = t > 7.6 && t < 10.4;
    m.stroke([sp(-22.5, 3.5), sp(22.5, 3.5), sp(22.5, 6.3), sp(-22.5, 6.3), sp(-22.5, 3.5)], 1, 0.75 * on);
    q(-22, 4.1, 44 * (done ? 1 : p), 1.6, 0.95 * on, 1);
    return m;
  }

  return {
    loop: LOOP,
    key: KEY,
    poseLoop: 6,
    frame(t, { reveal = null, columns = null, pose: poseT = null } = {}) {
      const pose = back(poseT === null ? alive(sample(keys, t), t, LOOP) : alive(sample(poseKeys, poseT), poseT, 6));
      if (poseT !== null) t = KEY;
      const draws = [];
      const P = { weight: 0.5, amb: 0.7 };
      draws.push({ mesh: "bench", tone: 0.13, rim: 0.25, ...P });
      draws.push({ mesh: "lbase", m: G, tone: 0.46, rim: 0.2, ...P });
      draws.push({ mesh: "lscreen", m: Sm, tone: 0.14, rim: 0.35, ...P });
      const led = clamp(seg(t, 0.75, 0.9) - seg(t, 10.45, 10.6), 0, 1);
      draws.push({ mesh: "board", m: BM, tone: 0.5, ...P });
      draws.push({ mesh: "chip", m: BM, tone: 0.24, ...P });
      draws.push({ mesh: "header", m: BM, tone: 0.8, ...P });
      draws.push({ mesh: "ports", m: BM, tone: 0.6, ...P });
      draws.push({ mesh: "led", m: BM, tone: 0.3 + 0.7 * led, amb: 1, accent: led, weight: 0.5 });
      // The jumper wires: three clean curves from the header to the laptop's side; the third is the one plugged.
      const wires = new Marks();
      const hand = (() => {
        const M = pose.caps[pose.caps.length - 4]; // the right arm's mitten (see back())
        return [fig.x + M[2] * fig.s, fig.y - M[3] * fig.s];
      })();
      for (let i = 0; i < 3; i++) {
        const a = i === 2 && !plugged(t) ? hand : pins[i];
        const b = port(i);
        // a clean sweep: out to the right along the bench, then up into the laptop side (never a hook)
        const c = [Math.max(a[0], b[0]) + 14 + i * 5, Math.max(a[1], b[1]) + 4 + i * 2];
        wires.curve(a, c, b, 1.7, 0.85);
      }
      const overlays = [screen(t).draw(), wires.draw(), silDraw(pose.caps, { screen: fig, cutY: edgeY, vp, W })];
      return { vp, eye, draws, overlays, labels: [], columns, reveal, light: [0.35, 0.8, 0.55] };
    },
  };
}
