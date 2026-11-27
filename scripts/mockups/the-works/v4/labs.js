// Labs (prompt 09): the person sits at a bench wiring a small single-board computer cabled to an
// open laptop. Loop (12 s): they plug a jumper wire onto the board's header, the status LED comes
// on, and the laptop comes alive: a terminal scrolling, columns of 1s and 0s flipping, a progress
// bar filling to done. They lean back for a beat, then reach in to rewire, and it starts again.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, frame, camera, mul, seg, easeOut, BAND_H, DEG } from "./kit.js";
import { samplePose, breathe, barsDraw, toLocal } from "./figurebars.js";

export const LOOP = 12;
export const KEY = 3.4; // the key beat: the wire in hand, the screen alive

const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function labs(band) {
  const W = band.W;
  const cam = { dist: 455, target: [0, 66, 0] };
  const { vp, eye } = camera(W, BAND_H, cam);
  const hw = (W / BAND_H) * cam.dist * Math.tan(11 * DEG);
  // Over the shoulder (prompt 10): the person sits with their back to us, in the foreground on
  // the left; the bench runs across behind them; the board sits to their right in clear view and
  // the laptop beyond it faces us (and them), so the figure hides none of the hardware.
  const A = [-hw + 50, 0, 62]; // the figure's anchor: the floor under the seat
  const top = 76; // the bench top
  band.upload("unit", new Mesh().box(0, 0, 0, 1, 1, 1));
  band.upload("stool", new Mesh().box(0, 44, 0, 34, 4, 30).cyl(0, 22, 0, 2.4, 42, 12).cyl(0, 1, 0, 14, 2, 20));
  const bx0 = -hw - 30, bx1 = hw + 30;
  band.upload("bench", new Mesh().box((bx0 + bx1) / 2, top - 2.5, -14, bx1 - bx0, 5, 68).box(-hw * 0.62, (top - 5) / 2, 16, 4.5, top - 5, 4.5).box(hw * 0.86, (top - 5) / 2, 16, 4.5, top - 5, 4.5));
  const B = [-hw * 0.24, top, 4]; // the board's origin (centre, on the bench)
  band.upload("board", new Mesh().box(0, 0.8, 0, 22, 1.6, 15));
  band.upload("soc", new Mesh().box(1, 2.2, 1, 6.5, 1.3, 6.5));
  band.upload("header", new Mesh().box(-1, 2.7, -6, 18, 2.2, 2.4));
  band.upload("ports", new Mesh().box(10.5, 3.2, -3, 4, 4.4, 5).box(10.5, 2.8, 3.6, 4, 3.6, 4.4));
  band.upload("led", new Mesh().box(-8.5, 2.2, 5.4, 2, 1.6, 2));
  band.upload("halo", new Mesh().cyl(-8.5, 1.8, 5.4, 6, 0.3, 20));
  const BS = 2.2; // hero scale, so the board reads at 240 px
  const pin = V.add(B, V.mul([-4, 3.8, -6], BS));
  const Mo = V.add(B, [30, 0, -26]); // a sensor module behind and right of the board
  band.upload("module", new Mesh().box(0, 1.6, 0, 6, 3.2, 6));
  // The laptop faces us (turned 14° toward the person): its screen is the clearest thing in the card.
  const LX = hw * 0.42;
  const G = mul(M4.T(LX, top, -20), M4.ry(-14 * DEG));
  band.upload("lbase", new Mesh().box(0, 1, 0, 76, 2, 46).box(0, 2.1, 5, 64, 0.3, 26));
  const Sm = mul(G, M4.T(0, 2, -23), M4.rx(-8 * DEG), S(76 / 64, 46 / 40, 1));
  band.upload("lscreen", new Mesh().box(0, 20, 0, 64, 40, 1.2));
  const clip = { inv: M4.inv(Sm), rect: new Float32Array([-29, 3, 29, 37.5]) };
  const usbA = V.add(B, V.mul([12.5, 3, -3], BS));
  const usbB = M4.apply3(G, [-38, 1.5, -6]);

  // The person, in the figure's local cm (x right on screen, y up from the floor under the seat).
  // Seated, back to us: lower and wider than standing, leaning a little into the bench.
  const to = (w) => toLocal(vp, W, BAND_H, A, w);
  const pinL = to(pin), liftL = to(V.add(pin, [0, 9, 4]));
  const arm = (o, tgt, n, I) => [o[0], o[1], (Math.atan2(tgt[1] - o[1], tgt[0] - o[0]) * 180) / Math.PI, Math.hypot(tgt[0] - o[0], tgt[1] - o[1]) * 0.97, n, 5, I];
  const body = (lean = 0, drop = 0) => [
    [lean * 0.4, 88 - drop, 22, 27, -lean * 0.004, 1.0], // the back
    [lean, 110 - drop, 23, 10, -lean * 0.006, 0.85], // the shoulders
    [lean * 1.3 + 1, 128 - drop * 1.2, 8, 10, 0, 0.5], // where a head would be: only a fading crowd
    [0, 62, 19, 10, 0, 0.7], // the seat
    [0, 40, 12, 14, 0, 0.3], // fading toward the floor
    [lean * 0.6 + 14, 104 - drop, 6, 9, 0, 0.0],
  ];
  const ENV = { top: [122, 142], floor: [30, 52] };
  const RS = [17, 108]; // the right shoulder
  const REACH = { blobs: body(4), arms: [arm(RS, liftL, 4, 0.9), [-15, 104, -100, 14, 2, 8, 0.25]], ...ENV };
  const PLUG = { blobs: body(5), arms: [arm(RS, pinL, 4, 0.95), [-15, 104, -100, 14, 2, 8, 0.25]], ...ENV };
  const HOLD = { ...PLUG, blobs: body(3) };
  const WATCH = { blobs: body(2), arms: [[15, 104, 70, 16, 3, 10, 0.35], [-15, 104, 110, 14, 2, 8, 0.25]], ...ENV };
  const BACK = { blobs: body(-3, 5), arms: [[15, 98, -80, 14, 2, 8, 0.25], [-15, 98, -100, 12, 2, 8, 0.2]], ...ENV };
  const UNPLUG = { blobs: body(4), arms: [arm(RS, liftL, 4, 0.85), [-15, 104, -100, 14, 2, 8, 0.25]], ...ENV };
  const keys = [
    [0, REACH],
    [0.7, PLUG],
    [1.2, PLUG],
    [2.0, HOLD],
    [4.4, HOLD],
    [5.2, WATCH],
    [7.8, WATCH],
    [8.6, BACK],
    [9.8, BACK],
    [10.6, UNPLUG],
    [11.3, UNPLUG],
    [12, REACH],
  ];
  // The pose test (prompt 10): a 6 s loop of the wiring gesture, the props at the key beat.
  const poseKeys = [[0, WATCH], [1.4, REACH], [2.1, PLUG], [3.6, HOLD], [4.8, WATCH], [6, WATCH]];
  const plugged = (t) => t >= 0.65 && t < 10.5;

  const box = (M, x, y, w, h, tone, extra = {}) => ({ mesh: "unit", m: mul(M, M4.T(x + w / 2, y + h / 2, 1.1), S(w, h, 0.5)), tone, weight: 0.24, amb: 0.9, clip, ...extra });
  /** The laptop's screen at loop time t: idle (a blinking cursor), waking, alive, done, sleeping. */
  function screen(t) {
    const out = [];
    const on = seg(t, 1.0, 1.4) * (1 - seg(t, 10.4, 11.0));
    const blink = Math.floor(t * 2.5) % 2 === 0 ? 0.8 : 0;
    if (on < 0.05) {
      out.push(box(Sm, -27, 32, 2.6, 3.4, blink));
      return out;
    }
    // The terminal: lines of code-shaped marks scroll up while it works (no words).
    const scroll = clamp((t - 1.4) / (7.8 - 1.4), 0, 1) * 34; // lines scrolled
    const pitch = 4.4, rows = 7;
    const first = Math.floor(scroll);
    const frac = scroll - first;
    for (let r = 0; r < rows + 1; r++) {
      const line = first + r;
      const y = 33 - (r - frac) * pitch;
      if (y < 9 || y > 34) continue;
      const indent = [0, 1, 2, 2, 1, 2, 3, 1, 0][line % 9] * 2.8;
      const len = 6 + hash(line) * 16;
      out.push(box(Sm, -27, y, 2, 2.6, 0.95 * on, { accent: 0.6 })); // the prompt mark, Labs accent
      out.push(box(Sm, -23.5 + indent, y, Math.min(len, 26 - indent), 2.6, 0.72 * on));
    }
    // Columns of 1s and 0s: tall marks are 1s, short pairs are 0s; they flip while it works.
    const tick = Math.floor(t * 6);
    const live = t > 1.6 && t < 7.8;
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 6; r++) {
        const bit = hash(c * 7 + r, live ? tick : 99) > 0.5;
        const x = 9 + c * 5, y = 30 - r * 4.4;
        if (bit) out.push(box(Sm, x, y, 1.8, 3.4, 0.9 * on));
        else out.push(box(Sm, x - 0.6, y + 0.4, 3, 2.6, 0.42 * on));
      }
    // The progress bar: an outline, filling to done; a short flash at done.
    const p = clamp((t - 2.0) / (7.6 - 2.0), 0, 1);
    const done = t > 7.6 && t < 10.4;
    const flash = t > 7.6 && t < 8.1 ? 1 : 0;
    out.push(box(Sm, -27, 3.5, 56, 0.9, 0.7 * on), box(Sm, -27, 7.4, 56, 0.9, 0.7 * on));
    out.push(box(Sm, -26, 4.4, 54 * (done ? 1 : p), 3, 0.95 * on, { accent: done ? 0.4 + 0.4 * flash : 0.3 }));
    return out;
  }

  function wire(a, b, sag, r, tone, accent = 0, pulseAt = -1) {
    const out = [];
    const N = 10;
    let prev = a;
    for (let i = 1; i <= N; i++) {
      const s = i / N;
      const p = [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s + Math.sin(Math.PI * s) * sag, a[2] + (b[2] - a[2]) * s];
      const d = V.sub(p, prev);
      const hot = pulseAt >= 0 ? Math.exp(-Math.pow((s - pulseAt) / 0.12, 2)) : 0; // a pulse travelling the cable
      out.push({ mesh: "unit", m: mul(frame(V.lerp(prev, p, 0.5), d), S(r * (1 + hot), V.len(d) + r * 0.6, r * (1 + hot))), tone: Math.min(1, tone + hot * 0.5), weight: 0.5, amb: 0.7, accent: Math.max(accent, hot * 0.9) });
      prev = p;
    }
    return out;
  }

  return {
    loop: LOOP,
    key: KEY,
    poseLoop: 6,
    frame(t, { reveal = null, columns = null, pose: poseT = null } = {}) {
      const fig = poseT === null ? breathe(samplePose(keys, t), t, LOOP) : breathe(samplePose(poseKeys, poseT), poseT, 6);
      if (poseT !== null) t = KEY;
      const draws = [];
      draws.push({ mesh: "stool", m: M4.T(A[0], 0, A[2]), tone: 0.22, amb: 0.7, rim: 0.2, weight: 0.5 });
      draws.push({ mesh: "bench", tone: 0.2, amb: 0.7, rim: 0.25, weight: 0.5 });
      // The board and its parts.
      const BM = mul(M4.T(...B), S(BS));
      const led = clamp(seg(t, 0.75, 0.9) - seg(t, 10.45, 10.6), 0, 1);
      draws.push({ mesh: "board", m: BM, tone: 0.5, amb: 0.6, weight: 0.5 });
      draws.push({ mesh: "soc", m: BM, tone: 0.22, amb: 0.5, weight: 0.5 });
      draws.push({ mesh: "header", m: BM, tone: 0.78, amb: 0.5, weight: 0.5 });
      draws.push({ mesh: "ports", m: BM, tone: 0.66, amb: 0.5, weight: 0.5 });
      draws.push({ mesh: "led", m: BM, tone: 0.35 + 0.65 * led, amb: 1, accent: led * 0.9, weight: 0.5 });
      if (led > 0) draws.push({ mesh: "halo", m: BM, tone: 0.55 * led, amb: 1, accent: led * 0.8, weight: 0.3 });
      draws.push({ mesh: "module", m: mul(M4.T(...Mo), S(BS)), tone: 0.6, amb: 0.6, weight: 0.5 });
      // The USB cable, along the bench.
      const pulse = seg(t, 0.75, 1.05);
      draws.push(...wire(usbA, usbB, -1.5, 1.8, 0.5, 0, pulse > 0 && pulse < 1 ? pulse : -1));
      // The jumper: from the module to the header when plugged, else to the hand.
      const end = plugged(t) ? pin : V.add(pin, [0, 9, 4]);
      draws.push(...wire(V.add(Mo, [0, 3.2 * BS, 0]), end, 9, 1.6, 0.86, 0.35));
      // The laptop.
      draws.push({ mesh: "lbase", m: G, tone: 0.42, amb: 0.6, rim: 0.2, weight: 0.5 });
      draws.push({ mesh: "lscreen", m: Sm, tone: 0.2, amb: 0.6, rim: 0.4, weight: 0.5 });
      draws.push(...screen(t));
      // The person last (depth sorts it), a little lower in tone than the work.
      const overlays = [barsDraw(fig, { anchor: A, vp, W, time: poseT ?? t })];
      return { vp, eye, draws, overlays, labels: [], columns, reveal, light: [0.35, 0.8, 0.55] };
    },
  };
}
