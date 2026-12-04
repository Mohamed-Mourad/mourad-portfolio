/* global HL, hairline */
/**
 * Relay: one long belt with three stations along its far side, Labs (a bench with a board),
 * Studio (a standing panel of cards) and Robotics (a robot at a wall). Blocks of work ride the
 * belt; a rail runs back along its near side with one token on it. The pointer, moved along the
 * belt, pushes the work near it on towards the next station, falling off with distance; the
 * station nearest takes the bright edge, and once the work passes Studio the token rides back to
 * Labs. The slider is how far the work moves.
 */
const {
  Cam, fit, proj, facing, rings, prism, unproj, poly, clamp,
  spring, stepS, tween, tset, tval, tdone, mk, solid, put, pointer, register, disposer,
} = HL;

const L = 270, BW = 9, SH = 6, R = 64, LIFT = 6;
const ST = [{ id: "labs", x: 42 }, { id: "studio", x: 135 }, { id: "robotics", x: 228 }];
const SY0 = -58, SY1 = -16, SY = (SY0 + SY1) / 2;
// The blocks' resting places along the belt: uneven, clustered just past Labs and before Robotics.
const XB = [22, 56, 76, 116, 176, 202];
const falloff = (u) => (u <= 0 ? 1 : u >= 1 ? 0.08 : 1 - u * 0.92);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let run = value;
  const C = Cam(45, 0.5, 1.36);
  fit(C, [[0, SY0, 0], [L, SY0, 0], [0, 24, 0], [L, 24, 0], [ST[0].x - 28, SY0, 62 + LIFT], [ST[2].x + 28, SY0, 62 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A rounded box; with `parts`, it is redrawn there when its station lifts. */
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 2, b = 0.9, parts = null) => {
    const [ring, inner] = rings(x0, y0, x1, y1, r, b), s = solid(parent);
    const draw = (dz) => put(s, prism(P, front, ring, inner, z0 + dz, z1 + dz));
    draw(0);
    if (parts) parts.push(draw);
    return s;
  };
  const upright = (parent, x0, x1, y0, z0, z1, cls, parts) => {
    const el = mk("path", { class: cls }, parent);
    const draw = (dz) => el.setAttribute("d", poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => P(x, y0, z + dz))));
    draw(0);
    parts.push(draw);
  };

  // The stations, behind the belt, back to front by x.
  const plates = {}, lifts = {};
  for (const s of ST) {
    const grp = mk("g", {}, g), x = s.x, y = SY, z = SH, q = [];
    // every part of a station is redrawn from q when the station lifts
    const part = (x0, y0, x1, y1, z0, z1, r, b) => box(grp, x0, y0, x1, y1, z0, z1, r, b, q);
    plates[s.id] = part(x - 30, SY0, x + 30, SY1, 0, SH, 7, 1.6);
    lifts[s.id] = { parts: q, t: tween(0), drawn: 0 };
    if (s.id === "labs") {
      part(x - 12, y - 8, x - 9, y + 8, z, z + 14, 1, 0.5);
      part(x + 9, y - 8, x + 12, y + 8, z, z + 14, 1, 0.5);
      part(x - 17, y - 11, x + 17, y + 11, z + 14, z + 17, 2, 1);
      part(x - 8, y - 6, x + 8, y + 6, z + 17, z + 18.6, 1, 0.5);
      for (let k = 0; k < 4; k++) part(x - 6 + k * 3.6, y - 4, x - 4 + k * 3.6, y - 2, z + 18.6, z + 20, 0.4, 0.2);
    } else if (s.id === "studio") {
      const py = y - 10;
      part(x - 22, py - 1.6, x + 22, py + 1.6, z, z + 40, 1, 0.5);
      for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++)
        upright(grp, x - 18 + c * 12.4, x - 7.6 + c * 12.4, py + 1.7, z + 22 - r * 10, z + 30 - r * 10, r === 1 && c === 2 ? "nf dash" : "nf lo", q);
    } else {
      const wy = SY0 + 4;
      part(x - 24, wy - 2, x + 24, wy + 2, z, z + 44, 1, 0.6);
      part(x + 2, wy + 2, x + 4, wy + 8, z + 26, z + 34, 0.6, 0.3);
      part(x + 1.5, wy + 8, x + 4.5, y + 8, z + 30, z + 33, 1, 0.5);
      part(x + 1.5, y + 5, x + 4.5, y + 8, z + 8, z + 33, 1, 0.5);
      part(x - 6, y + 3, x + 12, y + 15, z, z + 8, 3, 1);
    }
  }

  // The belt, the work on it, then the rail and its token in front.
  box(g, 0, -BW, L, BW, 0, 4, 4, 1.2);
  const blocks = XB.map((x0) => ({ x0, s: solid(g), sp: spring(0, { eps: 0.05 }), drawn: NaN }));
  box(g, 6, BW + 6, L - 6, BW + 9.5, 0, 2.5, 1, 0.4);
  const token = { s: solid(g), t: tween(1), drawn: NaN };

  function drawBlock(b) {
    const x = clamp(b.x0 + b.sp.x, 6, L - 6);
    if (x === b.drawn) return;
    b.drawn = x;
    const [ring, inner] = rings(x - 4, -4, x + 4, 4, 1.5, 0.7);
    put(b.s, prism(P, front, ring, inner, 4, 12));
  }
  function drawToken() {
    const t = tval(token.t, performance.now());
    if (t === token.drawn) return;
    token.drawn = t;
    const x = ST[0].x + t * (ST[1].x - ST[0].x), y = BW + 7.75;
    const [ring, inner] = rings(x - 3, y - 2.2, x + 3, y + 2.2, 1, 0.5);
    put(token.s, prism(P, front, ring, inner, 2.5, 6));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    for (const l of Object.values(lifts)) {
      const dz = tval(l.t, now);
      if (dz !== l.drawn) { l.drawn = dz; l.parts.forEach((d) => d(dz)); }
      if (!tdone(l.t, now)) moving = true;
    }
    for (const b of blocks) { if (stepS(b.sp, dt)) moving = true; drawBlock(b); }
    drawToken();
    if (!tdone(token.t, now)) moving = true;
    return moving;
  });
  bag.add(B.unregister);

  // At rest the eye starts at Labs, where the work starts.
  plates.labs.sil.classList.add("hi");
  let over = null, zone = "rest";
  /** Names where the pointer is: a station, or the stretch between two. */
  function name(x) {
    const near = ST.reduce((a, s) => (Math.abs(s.x - x) < Math.abs(a.x - x) ? s : a));
    if (Math.abs(near.x - x) < 30) return near.id;
    return x < ST[1].x ? "labs → studio" : "studio → robotics";
  }
  function retarget() {
    for (const b of blocks) b.sp.t = over === null ? 0 : run * falloff(Math.abs(b.x0 - over) / R) * (b.x0 <= over + 8 ? 1 : 0.35);
    const z = over === null ? "rest" : name(over);
    if (z !== zone) {
      zone = z;
      const lit = ST.find((s) => z === s.id)?.id ?? (z === "rest" ? "labs" : null);
      for (const s of ST) {
        plates[s.id].sil.classList.toggle("hi", s.id === lit);
        tset(lifts[s.id].t, z === s.id ? LIFT : 0, performance.now(), 0);
      }
      // past Studio, Studio's return rides back to Labs
      tset(token.t, over !== null && over > ST[1].x - 12 ? 0 : 1, performance.now(), 0);
    }
    read.textContent = zone;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 4);
      over = y > SY0 - 20 && y < 40 && x > -12 && x < L + 12 ? clamp(x, 0, L) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { run = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "relay",
  means: "One belt through Labs, Studio and Robotics: the pointer pushes the work on, and Studio's return rides back to Labs.",
  rules: [1, 3, 5, 8],
  range: [22, 36, 52],
  tour: [[95, 156], [184, 201], [273, 246], null],
  mount,
});
