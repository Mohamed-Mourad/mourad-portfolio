/* global HL, hairline */
/**
 * Workshop: one room cut away, two walls and a floor, and three zones on the floor, one per arm.
 * Labs, in the far corner, is a bench with a board on it; Studio, against the right wall, is a
 * standing panel of cards; Robotics, against the left wall, is a robot finishing that wall.
 * Markings on the floor join them: from Labs to each of the others, and back from Studio to Labs.
 * The pointer picks a zone: its floor rises with what stands on it and takes the bright edge,
 * and the other two follow a little, later the further they are. The slider is how high it rises.
 */
const {
  Cam, fit, proj, facing, rings, prism, unproj, poly, open,
  tween, tset, tval, tdone, mk, solid, put, pointer, register, disposer,
} = HL;

const W = 196, Dp = 132, WH = 58, PH = 3;
const Z = {
  labs: { x0: 14, y0: 14, x1: 70, y1: 62 },
  studio: { x0: 98, y0: 12, x1: 184, y1: 64 },
  robotics: { x0: 12, y0: 76, x1: 78, y1: 122 },
};
const mid = (z) => [(z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.3);
  fit(C, [[0, 0, -6], [W, 0, -6], [0, Dp, -6], [W, Dp, -6], [0, 0, WH], [W, 0, WH], [0, Dp, WH]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = (parent, x0, y0, x1, y1, z0, z1, r, b, parts) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b), s = solid(parent);
    const draw = (dz) => put(s, prism(P, front, ring, inner, z0 + dz, z1 + dz));
    draw(0);
    if (parts) parts.push(draw);
    return s;
  };
  const face = (parent, pts, cls, parts) => {
    const el = mk("path", { class: cls }, parent);
    const draw = (dz) => el.setAttribute("d", poly(pts.map(([x, y, z]) => P(x, y, z + dz))));
    draw(0);
    parts.push(draw);
  };

  // The floor, the markings on it, then the two walls: everything that never moves.
  box(g, 0, 0, W, Dp, -6, 0, 10, 2);
  const [lx, ly] = mid(Z.labs), [sx, sy] = mid(Z.studio), [rx, ry] = mid(Z.robotics);
  mk("path", { class: "nf dash", d: open([P(Z.labs.x1, sy - 6, 0), P(Z.studio.x0, sy - 6, 0)]) }, g);
  mk("path", { class: "nf dash", d: open([P(Z.studio.x0, sy + 8, 0), P(Z.labs.x1, sy + 8, 0)]) }, g);
  mk("path", { class: "nf dash", d: open([P(lx, Z.labs.y1, 0), P(lx, Z.robotics.y0, 0)]) }, g);
  box(g, 0, 0, W, 4, 0, WH, 2, 0.8);
  box(g, 0, 0, 4, Dp, 0, WH, 2, 0.8);

  const zones = {};
  function zone(id, build) {
    const z = Z[id], grp = mk("g", {}, g), q = [];
    const pad = box(grp, z.x0, z.y0, z.x1, z.y1, 0, PH, 6, 1.4, q);
    build(grp, q, (x0, y0, x1, y1, z0, z1, r, b) => box(grp, x0, y0, x1, y1, z0, z1, r, b, q));
    zones[id] = { pad, q, t: tween(0), drawn: 0 };
  }
  const T = PH;
  zone("labs", (grp, q, part) => {
    part(lx - 12, ly - 8, lx - 9, ly + 8, T, T + 14, 1, 0.5);
    part(lx + 9, ly - 8, lx + 12, ly + 8, T, T + 14, 1, 0.5);
    part(lx - 17, ly - 11, lx + 17, ly + 11, T + 14, T + 17, 2, 1);
    part(lx - 8, ly - 6, lx + 8, ly + 6, T + 17, T + 18.6, 1, 0.5);
    for (let k = 0; k < 4; k++) part(lx - 6 + k * 3.6, ly - 4, lx - 4 + k * 3.6, ly - 2, T + 18.6, T + 20, 0.4, 0.2);
  });
  zone("studio", (grp, q, part) => {
    const py = Z.studio.y0 + 8;
    part(sx - 26, py - 1.6, sx + 26, py + 1.6, T, T + 42, 1, 0.5);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const x0 = sx - 22 + c * 11.4, z0 = T + 24 - r * 11;
      face(grp, [[x0, py + 1.7, z0], [x0 + 9.4, py + 1.7, z0], [x0 + 9.4, py + 1.7, z0 + 8.5], [x0, py + 1.7, z0 + 8.5]], r === 1 && c === 3 ? "nf dash" : "nf lo", q);
    }
  });
  zone("robotics", (grp, q, part) => {
    // the robot faces the left wall: a base, a mast, a boom to the wall, a trowel on the wall
    part(rx - 2, ry - 8, rx + 12, ry + 8, T, T + 8, 3, 1);
    part(rx + 2, ry - 1.5, rx + 5, ry + 1.5, T + 8, T + 34, 1, 0.5);
    part(6, ry - 1.5, rx + 5, ry + 1.5, T + 31, T + 34, 1, 0.5);
    part(4.2, ry - 5, 7, ry + 5, T + 26, T + 38, 0.6, 0.3);
    // the stretch of wall already finished, a smooth band beside the rough
    face(grp, [[4.1, ry - 26, T + 12], [4.1, ry - 6, T + 12], [4.1, ry - 6, T + 46], [4.1, ry - 26, T + 46]], "nf lo", q);
  });

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const z of Object.values(zones)) {
      const dz = tval(z.t, now);
      if (dz !== z.drawn) { z.drawn = dz; z.q.forEach((d) => d(dz)); }
      if (!tdone(z.t, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // At rest the eye starts at Labs, in the far corner, where the work starts.
  zones.labs.pad.sil.classList.add("hi");
  let act = null;
  function choose(id) {
    if (id === act) return;
    act = id;
    const now = performance.now(), ids = Object.keys(Z), a = ids.indexOf(id);
    ids.forEach((k, i) => {
      // the picked zone rises; the others follow a little, later the further they are
      tset(zones[k].t, a < 0 ? 0 : k === id ? lift : lift * 0.3, now, a < 0 ? 0 : Math.abs(i - a) * 50);
      zones[k].pad.sil.classList.toggle("hi", id ? k === id : k === "labs");
    });
    read.textContent = id ?? "rest";
    B.wake();
  }
  /** The zone whose resting floor is under the pointer, read on the plane of the zones' tops. */
  function hit(p) {
    const [x, y] = unproj(C, p[0], p[1], PH);
    for (const [id, z] of Object.entries(Z)) if (x > z.x0 - 6 && x < z.x1 + 6 && y > z.y0 - 6 && y < z.y1 + 6) return id;
    return null;
  }
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; const a = act; act = undefined; choose(a); }, destroy: bag.dispose };
}

hairline({
  name: "workshop",
  means: "One room, three zones: Labs in the corner, Studio at the panel, Robotics at the wall, with the floor marked between them.",
  rules: [1, 5, 6, 9],
  range: [8, 14, 20],
  tour: [[174, 147], [265, 193], [121, 176], null],
  mount,
});
