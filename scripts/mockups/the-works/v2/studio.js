// Studio: the person in front of three floating screens: a phone with an app layout, a dashboard
// with a chart, an AI chat panel. Shapes and bars only, never words or numbers. The hand moves the
// screens: panels near it lift and follow, and settle into the layout when it moves away; the chat
// answers being touched with a new bubble growing in.
import { M4, clamp } from "./render/index.js";
import { Mesh, V, S, camera, halfWidth, seg, easeOut, crit, cs, mul, BAND_H, DEG } from "./kit.js";
import { Figure } from "./figure.js";

const PROJECTED = { weight: 0.22, rim: 0.1, amb: 0.7 };

function panelMeshes(band, key, w, h, r, build) {
  band.upload(`${key}:out`, new Mesh().rrect(0, 0, -0.8, w + 3.2, h + 3.2, r + 1.4, 1));
  band.upload(`${key}:scr`, new Mesh().rrect(0, 0, 0, w, h, r, 1.2));
  const c1 = new Mesh(), c2 = new Mesh();
  build(c1, c2);
  band.upload(`${key}:c1`, c1);
  band.upload(`${key}:c2`, c2);
}

export function studio(band) {
  const W = band.W, hw = halfWidth(W);
  const home = -hw + 50;
  const fig = new Figure(band, { home, z: 6, lane: [home - 4, home + 46], restYaw: 58 * DEG });
  const { vp, eye } = camera(W, BAND_H);
  const cx = -hw + 0.6 * 2 * hw;
  const z1 = 1.1; // content sits just in front of the screen
  // The phone: a speaker slit, a header, three list rows (avatar and two bars), a tab bar, a home bar.
  panelMeshes(band, "phone", 42, 84, 7, (c1, c2) => {
    c1.rrect(0, 29, z1, 34, 11, 3, 0.8);
    for (const y of [13, -1, -15]) {
      c1.rrect(-11, y, z1, 9, 9, 4.5, 0.8);
      c2.box(5, y + 2.4, z1, 17, 4.4, 0.8).box(2.2, y - 3, z1, 11.4, 4.4, 0.8);
    }
    for (let i = 0; i < 4; i++) c1.rrect(-13.5 + i * 9, -31, z1, 5, 5, 1.5, 0.8);
    c2.rrect(0, 38.6, z1, 10, 2.6, 1.3, 0.8).rrect(0, -38.4, z1, 14, 2.4, 1.2, 0.8);
  });
  // The dashboard: a sidebar, three tiles, a bar chart (vertical bars engrave cleanly).
  panelMeshes(band, "dash", 118, 78, 4, (c1, c2) => {
    c1.rrect(-48, 0, z1, 14, 68, 2.5, 0.8);
    for (let i = 0; i < 3; i++) {
      c1.rrect(-20 + i * 31, 25, z1, 27, 15, 2.5, 0.8);
      c2.box(-24 + i * 31, 27, z1 + 0.3, 13, 4.4, 0.8);
    }
    const hs = [16, 24, 20, 31, 27, 37, 33, 43];
    hs.forEach((h, i) => c2.box(-26 + i * 10.2, -32 + h / 2, z1, 5.6, h, 0.8));
    c1.box(9.6, -33.2, z1 - 0.2, 84, 2.4, 0.6);
  });
  // The chat: a header, the input with its send button; bubbles are drawn per message.
  panelMeshes(band, "chat", 58, 82, 7, (c1, c2) => {
    c1.rrect(0, 33, z1, 48, 8, 3, 0.8);
    c1.rrect(-5, -32, z1, 40, 9, 4.5, 0.8);
    c2.rrect(20, -32, z1, 9, 9, 4.5, 0.8);
  });
  band.upload("bubL", new Mesh().rrect(0, 5, z1, 32, 10, 4.5, 0.8));
  band.upload("bubR", new Mesh().rrect(0, 5, z1, 26, 10, 4.5, 0.8));
  const panels = [
    { key: "phone", w: 42, h: 84, slot: [cx - 60, 112, 10], order: 0 },
    { key: "dash", w: 118, h: 78, slot: [cx + 16, 130, -16], order: 1 },
    { key: "chat", w: 58, h: 82, slot: [cx + 78, 100, 12], order: 2 },
  ];
  for (const p of panels) {
    p.pos = p.slot.map((x) => cs(x));
    p.lift = cs(0);
    p.held = false;
  }
  const bubbles = [{ side: "L", born: -9 }, { side: "R", born: -9 }, { side: "L", born: -9 }];
  let lastBubble = -9, inChat = false, clock = 0;
  const handZ = 22;
  const yawP = -10 * DEG; // the screens turn a little toward the person
  const panelM = (p) => mul(M4.T(p.pos[0].x, p.pos[1].x, p.pos[2].x + p.lift.x * 16), M4.ry(yawP), M4.rx(-p.lift.x * 6 * DEG));
  const scr = (p) => band.toScreen(vp, [p.pos[0].x, p.pos[1].x, p.pos[2].x]);
  const halfPx = (p) => {
    const a = band.toScreen(vp, [p.slot[0] - p.w / 2, p.slot[1] - p.h / 2, p.slot[2]]);
    const b = band.toScreen(vp, [p.slot[0] + p.w / 2, p.slot[1] + p.h / 2, p.slot[2]]);
    return [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2];
  };
  const P0 = band.toScreen(vp, panels[0].slot), P2 = band.toScreen(vp, panels[2].slot);
  const demo = [
    // 0.35 s after Labs' demo, so the two cards don't move in unison.
    [2.25, null],
    [2.3, band.toScreen(vp, [home + 40, 112, handZ])],
    [2.75, [P0[0], P0[1] + 4]],
    [3.25, [P0[0] - 10, P0[1] - 16]],
    [3.65, [P2[0] - 4, P2[1] + 8]],
    [4.25, [P2[0] - 2, P2[1] + 10]],
    [4.3, null],
  ];
  let last = { draws: [] };

  return {
    figure: fig,
    demo,
    update(dt, { t, pointer, reduced }) {
      clock += dt;
      const target = pointer ? band.toPlane(vp, pointer[0], clamp(pointer[1], 8, BAND_H - 8), handZ) : null;
      fig.update(dt, { target, reduced });
      const H = target ? fig.hand.map((s) => s.x) : null;
      const hs = H ? band.toScreen(vp, H) : null;
      // Which panel the hand holds: the one under it (front first); it follows, rubber-banded to
      // 40 units from its slot, and lets go past 70.
      let held = panels.find((p) => p.held);
      if (!hs && held) held = held.held = false;
      if (hs && !held) {
        for (const p of [...panels].sort((a, b) => b.slot[2] - a.slot[2])) {
          const s = scr(p), [hx, hy] = halfPx(p);
          if (Math.abs(hs[0] - s[0]) < hx + 4 && Math.abs(hs[1] - s[1]) < hy + 4) {
            p.held = true;
            p.grab = [p.pos[0].x - H[0], p.pos[1].x - H[1]];
            held = p;
            break;
          }
        }
      }
      for (const p of panels) {
        let goal = p.slot;
        if (p.held && H) {
          const want = [H[0] + p.grab[0], H[1] + p.grab[1]];
          const d = [want[0] - p.slot[0], want[1] - p.slot[1]], dl = Math.hypot(...d);
          if (dl > 70) p.held = false;
          else {
            const k = dl > 40 ? 40 / dl : 1;
            goal = [p.slot[0] + d[0] * k, p.slot[1] + d[1] * k, p.slot[2]];
          }
        }
        const s = scr(p), [hx, hy] = halfPx(p);
        const prox = hs ? clamp(1 - (Math.max(Math.abs(hs[0] - s[0]) - hx, Math.abs(hs[1] - s[1]) - hy, 0) / 40), 0, 1) : 0;
        const liftT = p.held ? 1 : prox * 0.35;
        if (reduced) {
          p.pos.forEach((c, i) => ((c.x = goal[i]), (c.v = 0)));
          p.lift.x = liftT;
        } else {
          const w = hs ? 14 : 7;
          p.pos.forEach((c, i) => crit(c, goal[i], w, dt));
          crit(p.lift, liftT, w, dt);
        }
      }
      // The chat answers a touch with a new bubble.
      const chat = panels[2];
      const cs2 = scr(chat), [cxh, cyh] = halfPx(chat);
      const over = hs && Math.abs(hs[0] - cs2[0]) < cxh && Math.abs(hs[1] - cs2[1]) < cyh;
      if (over && !inChat && clock - lastBubble > 0.7) {
        bubbles.push({ side: bubbles[bubbles.length - 1].side === "L" ? "R" : "L", born: clock });
        lastBubble = clock;
        if (bubbles.length > 6) bubbles.shift();
      }
      inChat = !!over;

      const draws = [];
      const front = easeOut(seg(t, 0, 0.6));
      const fc = band.toScreen(vp, [home, 100, 0]);
      const reveal = t < 1.2 ? { x: band.nearestStem(fc[0]), r: easeOut(seg(t, 0.4, 1.2)) * W, front: front * BAND_H } : null;
      for (const d of fig.draws({ reveal })) draws.push(d);
      for (const p of panels) {
        const k = easeOut(seg(t, 0.9 + p.order * 0.12, 1.16 + p.order * 0.12));
        if (k <= 0) continue;
        const M = mul(panelM(p), M4.T(0, 0, (1 - k) * 22));
        const glow = 1 + p.lift.x * 0.2;
        const ck = easeOut(seg(t, 1.35 + p.order * 0.1, 1.65 + p.order * 0.1));
        draws.push({ mesh: `${p.key}:out`, m: M, tone: 0.82 * k * glow, accent: p.lift.x * 0.45, ...PROJECTED });
        draws.push({ mesh: `${p.key}:scr`, m: M, tone: 0.16 * k, ...PROJECTED });
        draws.push({ mesh: `${p.key}:c1`, m: M, tone: 0.48 * ck * glow, ...PROJECTED });
        draws.push({ mesh: `${p.key}:c2`, m: M, tone: 0.86 * ck * glow, ...PROJECTED });
        if (p.key === "chat" && ck > 0) {
          // Newest at the foot; each grows in over 240 ms and pushes the rest up.
          let y = -20;
          for (let i = bubbles.length - 1; i >= 0; i--) {
            const b = bubbles[i];
            const g = reduced ? 1 : easeOut((clock - b.born) / 0.24);
            const h = 13 * g;
            if (y + h > 28) break;
            const x = b.side === "L" ? -8 : 9;
            draws.push({ mesh: b.side === "L" ? "bubL" : "bubR", m: mul(M, M4.T(x, y, 0), S(1, Math.max(0.02, g), 1)), tone: (b.side === "L" ? 0.5 : 0.84) * ck * glow, accent: b.born === lastBubble && g < 1 ? 0.4 : 0, ...PROJECTED });
            y += h;
          }
        }
      }
      last = { vp, eye, draws, labels: [], columns: { front, alpha: 1 - seg(t, 1.4, 2.0) }, light: [0.35, 0.6, 0.9] };
    },
    frame: () => last,
  };
}
