/* global HL, hairline */
/**
 * Platforms: three plinths in a triangle, one per arm. Labs, at the back, holds a bench with a
 * board on it; two belts run from it, one to Studio (a standing panel of cards) and one to
 * Robotics (a robot at a wall). A rail runs back from Studio to Labs. The pointer picks a plinth:
 * it lifts and takes the bright edge, the blocks on its belt run on towards it, staggered from it,
 * and when Studio is picked the token on the rail rides back to Labs. The slider is how far the
 * blocks run.
 *
 * Square corners, on purpose (founder, 4 Dec 2026): Hairline's rule 09 rounds every corner, but the
 * site's corners are square, so every solid here is a sharp box. Its silhouette is bright, and only
 * its three near edges are drawn inside it, dim: the two top-front edges and the front corner.
 */
const {
  Cam, fit, proj, unproj, poly, open, seg, hull, clamp,
  tween, tset, tval, tdone, mk, solid, put, pointer, register, disposer,
} = HL;

const D = 112, H = 10, PW = 30, LIFT = 7;
const ARMS = [
  { id: "labs", x: 0, y: 0 },
  { id: "studio", x: 0, y: D },
  { id: "robotics", x: D, y: 0 },
];
// Where each belt's blocks rest (0 at Labs, 1 at the far plinth): uneven, mid-journey.
const REST = { studio: [0.18, 0.52, 0.8], robotics: [0.32, 0.66] };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let run = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[-PW, -PW, 0], [D + PW, -PW, 0], [-PW, D + PW, 0], [D + PW, D + PW, 0], [-PW, -PW, 60], [D + PW, -PW, 62]], 200, 170);
  const P = proj(C);
  const g = mk("g", {}, svg);

  /**
   * A sharp box from (x0, y0, z0) to (x1, y1, z1): its silhouette, and as its crease the three near
   * edges, which meet at the corner nearest the eye (largest x + y at this camera).
   */
  function sharp(x0, y0, x1, y1, z0, z1) {
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const pts = c.map(([x, y]) => P(x, y, z0)).concat(c.map(([x, y]) => P(x, y, z1)));
    return {
      sil: poly(hull(pts)),
      crease: open([P(x0, y1, z1), P(x1, y1, z1), P(x1, y0, z1)]) + seg(P(x1, y1, z1), P(x1, y1, z0)),
    };
  }
  /** A sharp box, redrawn with a lift dz. */
  function box(parent, x0, y0, x1, y1, z0, z1) {
    const s = solid(parent);
    const draw = (dz) => put(s, sharp(x0, y0, x1, y1, z0 + dz, z1 + dz));
    return { s, draw };
  }
  /** A flat outline standing in the plane y = y0, from (x0, z0) to (x1, z1). */
  function upright(parent, x0, x1, y0, z0, z1, cls) {
    const el = mk("path", { class: cls }, parent);
    return (dz) => el.setAttribute("d", poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => P(x, y0, z + dz))));
  }

  // The plinths and what stands on them, each a group redrawn when its lift moves.
  const plinths = {};
  function plinth(a) {
    const grp = mk("g", {}, g), parts = [];
    const base = box(grp, a.x - PW, a.y - PW, a.x + PW, a.y + PW, 0, H);
    parts.push(base.draw);
    if (a.id === "labs") {
      // a bench: two trestles and a top, a board on the top with a row of headers
      parts.push(box(grp, a.x - 12, a.y - 9, a.x - 9, a.y + 9, H, H + 14).draw);
      parts.push(box(grp, a.x + 9, a.y - 9, a.x + 12, a.y + 9, H, H + 14).draw);
      parts.push(box(grp, a.x - 17, a.y - 12, a.x + 17, a.y + 12, H + 14, H + 17).draw);
      parts.push(box(grp, a.x - 8, a.y - 6, a.x + 8, a.y + 6, H + 17, H + 18.6).draw);
      for (let k = 0; k < 4; k++) parts.push(box(grp, a.x - 6 + k * 3.6, a.y - 4, a.x - 4 + k * 3.6, a.y - 2, H + 18.6, H + 20).draw);
    } else if (a.id === "studio") {
      // a standing panel at the back, with a grid of cards on its face and one slot still empty
      const y = a.y - 14;
      parts.push(box(grp, a.x - 22, y - 1.6, a.x + 22, y + 1.6, H, H + 40).draw);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++)
        parts.push(upright(grp, a.x - 18 + c * 12.4, a.x - 18 + c * 12.4 + 10.4, y + 1.7, H + 22 - r * 10, H + 30 - r * 10, r === 1 && c === 2 ? "nf dash" : "nf lo"));
    } else {
      // a wall at the back, and a robot: a base, a mast, a boom reaching the wall, a trowel on it
      const wy = a.y - 18;
      parts.push(box(grp, a.x - 24, wy - 2, a.x + 24, wy + 2, H, H + 44).draw);
      parts.push(box(grp, a.x + 2, wy + 2, a.x + 4, wy + 8, H + 26, H + 34).draw);
      parts.push(box(grp, a.x + 1.5, wy + 8, a.x + 4.5, a.y + 6, H + 30, H + 33).draw);
      parts.push(box(grp, a.x + 1.5, a.y + 3, a.x + 4.5, a.y + 6, H + 8, H + 33).draw);
      parts.push(box(grp, a.x - 6, a.y + 1, a.x + 12, a.y + 15, H, H + 8).draw);
    }
    plinths[a.id] = { grp, parts, base: base.s, lift: tween(0), drawn: NaN };
  }

  // Belts, a rail and the blocks on them. Back to front: Labs, the belts and rail, then the far plinths.
  plinth(ARMS[0]);
  const belts = {};
  function belt(id, along) {
    const grp = mk("g", {}, g);
    // along y for Studio, along x for Robotics; the belt runs between the plinths' edges
    const a0 = PW + 2, a1 = D - PW - 2, w = 8;
    const r = along === "y" ? box(grp, -w, a0, w, a1, 0, 4) : box(grp, a0, -w, a1, w, 0, 4);
    r.draw(0);
    const blocks = REST[id].map((t0) => {
      const s = solid(grp);
      return { s, t: tween(t0), t0, drawn: NaN };
    });
    belts[id] = { along, a0, a1, blocks };
  }
  belt("studio", "y");
  belt("robotics", "x");
  // the rail back from Studio to Labs, inside the triangle beside the Studio belt, and the token riding it
  const railG = mk("g", {}, g), RX0 = 13, RX1 = 16.5;
  box(railG, RX0, PW + 2, RX1, D - PW - 2, 0, 2.5).draw(0);
  const token = { s: solid(railG), t: tween(0.85), drawn: NaN };
  plinth(ARMS[1]);
  plinth(ARMS[2]);

  function drawBlock(bl, b) {
    const t = tval(bl.t, performance.now());
    if (t === bl.drawn) return;
    bl.drawn = t;
    const p = b.a0 + 5 + t * (b.a1 - b.a0 - 10);
    const [x, y] = b.along === "y" ? [0, p] : [p, 0];
    put(bl.s, sharp(x - 3.5, y - 3.5, x + 3.5, y + 3.5, 4, 11));
  }
  function drawToken() {
    const t = tval(token.t, performance.now());
    if (t === token.drawn) return;
    token.drawn = t;
    const y = PW + 6 + t * (D - 2 * PW - 12), x = (RX0 + RX1) / 2;
    put(token.s, sharp(x - 2.2, y - 3, x + 2.2, y + 3, 2.5, 6));
  }
  function drawPlinth(p) {
    const dz = tval(p.lift, performance.now());
    if (dz === p.drawn) return;
    p.drawn = dz;
    p.parts.forEach((d) => d(dz));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of Object.values(plinths)) { drawPlinth(p); if (!tdone(p.lift, now)) moving = true; }
    for (const b of Object.values(belts)) for (const bl of b.blocks) { drawBlock(bl, b); if (!tdone(bl.t, now)) moving = true; }
    drawToken();
    if (!tdone(token.t, now)) moving = true;
    return moving;
  });
  bag.add(B.unregister);

  // At rest the eye starts at Labs, where the work starts.
  plinths.labs.base.sil.classList.add("hi");
  let act = null;
  function choose(id) {
    if (id === act) return;
    act = id;
    const now = performance.now();
    for (const a of ARMS) {
      const p = plinths[a.id];
      tset(p.lift, a.id === id ? LIFT : 0, now, 0);
      p.base.sil.classList.toggle("hi", id ? a.id === id : a.id === "labs");
    }
    // the picked arm's belt runs on towards it: the block nearest it first
    for (const [bid, b] of Object.entries(belts)) {
      const n = b.blocks.length;
      b.blocks.forEach((bl, k) => {
        const on = bid === id || id === "labs";
        const to = on ? clamp(bl.t0 + (id === "labs" ? -run * 0.6 : run), 0.04, 0.96) : bl.t0;
        tset(bl.t, to, now, (id === "labs" ? k : n - 1 - k) * 45);
      });
    }
    tset(token.t, id === "studio" ? 0.08 : 0.85, now, id === "studio" ? 120 : 0);
    read.textContent = id ?? "rest";
    B.wake();
  }

  /** The plinth nearest the pointer on the plane of the plinths' resting tops, if it is over one. */
  function hit(pt) {
    const [x, y] = unproj(C, pt[0], pt[1], H);
    let best = null, bd = PW + 8;
    for (const a of ARMS) {
      const d = Math.max(Math.abs(x - a.x), Math.abs(y - a.y));
      if (d < bd) { bd = d; best = a.id; }
    }
    return best;
  }

  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { run = v; const a = act; act = undefined; choose(a); }, destroy: bag.dispose };
}

hairline({
  name: "platforms",
  means: "Three plinths: belts carry work from Labs to Studio and Robotics, and a rail carries Studio's return to Labs.",
  rules: [1, 2, 5, 9],
  range: [0.08, 0.16, 0.26],
  tour: [[200, 136], [81, 196], [319, 196], null],
  mount,
});
