/*
  The spider (Robotics): an orb-weaver at the hub of its web, strung across a concrete bay drawn
  like a construction sheet. Ported from experiments/creatures/spider/index.html (Specimen); the
  host (engine/host.ts) owns the canvases, loop and input. Card-mode changes are listed in
  docs/design/morad-com/05-creatures-in-cards.md ("Changed from the prototypes").
*/
import type { LinesParams } from "../engine/lines";
import { DEG, M4, Spring, clamp, follow, follow60, lerp, prng, v3, type Mat4, type Vec2, type Vec3 } from "../engine/math";
import { READOUT_ALPHA, type Creature, type CreatureFactory, type Host, type Input, type Sample } from "../engine/types";
import { Renderer, STRUCTURE, type Item } from "./render";
import { SC, Spider } from "./spider";
import { BAY, WebSim, buildWeb, type Clock, type Web } from "./web";

const NAMES = { hub: "hub", stab: "stabilimentum", spiral: "capture spiral", radius: "radius", frame: "frame thread", moor: "mooring", anchor: "anchor",
  ceph: "cephalothorax", abd: "abdomen", spin: "spinnerets", leg: "leg I" } as const;
type Key = keyof typeof NAMES;
const KEYS = Object.keys(NAMES) as Key[];

const BODY: Array<[Vec3, Vec3, number, number, number, number]> = [ // [scale, offset, tone, sat, ramp, pattern]: carapace, head, abdomen, spinnerets, jaws
  [[0.037, 0.043, 0.02], [0, 0.022, 0.006], 0.7, 0.2, 0.72, 0],
  [[0.023, 0.022, 0.017], [0, 0.056, 0.01], 0.74, 0.24, 0.74, 0],
  [[0.05, 0.072, 0.036], [0, -0.084, 0.014], 0.6, 0.9, 0.5, 1],
  [[0.011, 0.014, 0.009], [0, -0.16, 0.004], 0.5, 0.4, 0.4, 0],
  [[0.007, 0.012, 0.007], [-0.009, 0.074, 0.0], 0.34, 0.5, 0.3, 0], [[0.007, 0.012, 0.007], [0.009, 0.074, 0.0], 0.34, 0.5, 0.3, 0]];
const LEG_R = [0.0098, 0.0074, 0.0052]; // femur, tibia, metatarsus radius (body units)
const RAMP_STOPS = ["#2a2108", "#6e5410", null, "#ffe66e", "#fff6d2"] as const; // the middle stop is the accent (--robotics)

// a limb segment as a lit spindle between two world points
function limb(P0: Vec3, P1: Vec3, r: number, tone = 0.62): Item {
  const dvec = v3.sub(P1, P0), len = v3.len(dvec) || 1e-6, y = v3.scale(dvec, 1 / len);
  let x = v3.cross(y, [0, -1, 0]); if (v3.len(x) < 1e-4) x = [1, 0, 0]; x = v3.norm(x); const z = v3.cross(x, y), m = v3.lerp(P0, P1, 0.5);
  return { mesh: "sphere", model: new Float32Array([x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, m[0], m[1], m[2], 1]), scale: [r, len * 0.56, r * 0.9], tone, sat: 0.2, ramp: 0.5, pattern: 2 };
}

/**
 * Card-mode prime: 1/60 s steps from construction until the web has sagged under the spider and
 * rung down (sim.energy < 6e-3, spider settled). Measured (seed 23, any card width): settled()
 * first holds at step 111; peak node speed is 3e-4 by step 240 and 1.6e-5 by 360, where the sag
 * has converged to well under a device pixel. 360, so the still is the true rest.
 */
const PRIME_STEPS = 360;

class SpiderCreature implements Creature {
  readonly ok: boolean;
  readonly glCanvas: HTMLCanvasElement | null;
  readonly primeSteps: number;
  private host: Host;
  private card: boolean;
  private bg: HTMLCanvasElement;
  private cv: HTMLCanvasElement;
  private ov: HTMLCanvasElement;
  private o: CanvasRenderingContext2D;
  private ob: CanvasRenderingContext2D;
  private r: Renderer | null = null;
  private ramp: Float32Array;
  private inset: number;
  private rand = prng(97);
  private clock: Clock = { t: 0 };
  private web: Web;
  private sim: WebSim;
  private sp: Spider;
  private camAz = new Spring(0, 2.5, 1);
  private camEl = new Spring(0, 2.5, 1);
  private light: Vec3 = [-0.45, -0.75, 0.6];
  private lightMoving = false;
  private instr = 0;
  private labels = Object.fromEntries(KEYS.map((k) => [k, 0])) as Record<Key, number>;
  private lastLabelPos: Partial<Record<Key, Vec2>> = {};
  private near = false;
  private events: Array<{ node: number | null; mag: number }> = [];
  private bodyScreen: Vec2 | null = null;
  private S = 100;
  // what step() leaves for draw()
  private VP: Mat4 = new Float32Array(16);
  private cam: Vec3 = [0, 0, 0];
  private B: Mat4 = new Float32Array(16);
  // card mode
  private engaged = false;
  private wokeAt = -99;
  private readout = 0;

  constructor(host: Host) {
    this.host = host;
    this.card = host.mode === "card";
    this.primeSteps = this.card ? PRIME_STEPS : 0;
    this.bg = host.canvas(); this.cv = host.canvas(); this.ov = host.canvas();
    this.o = this.ov.getContext("2d")!; this.ob = this.bg.getContext("2d")!;
    const { palette } = host;
    this.ramp = new Float32Array(RAMP_STOPS.flatMap((h) => (h ? [1, 3, 5].map((i) => parseInt(h.substring(i, i + 2), 16) / 255) : [...palette.accent])));
    this.inset = parseFloat(getComputedStyle(host.el).getPropertyValue("--creature-inset")) || 16;
    this.web = buildWeb(this.card ? 23 : 11); this.sim = new WebSim(this.web, this.clock); this.sp = new Spider(this.web, this.sim, this.clock, this.rand);
    let ok = false;
    const gl = this.cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (gl) {
      try { this.r = new Renderer(gl); ok = true; } catch { this.r = null; }
    }
    this.ok = ok;
    this.glCanvas = ok ? this.cv : null;
  }

  private scale(w: number, h: number) {
    return this.card ? h / 2.35 : w < 600 ? Math.min(w / 2.75, h / 2.6) : Math.min(w / 3.1, h / 2.75);
  }
  private camera(w: number, h: number) {
    const S = this.scale(w, h); this.S = S;
    const D = 6, fovy = 2 * Math.atan(h / 2 / (S * D)), az = -10 * DEG + this.camAz.x, el = 6 * DEG + this.camEl.x;
    const ctr = [0.04, 0, this.card ? 1.0 : 1.04], eye = v3.add(ctr, [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)]);
    return { VP: M4.mul(M4.persp(fovy, w / h, 0.1, 60), M4.lookAt(eye, ctr, [0, 0, 1])), cam: eye, S };
  }
  private project(VP: Mat4, p: readonly number[], w: number, h: number): Vec2 {
    const x = VP[0]! * p[0]! + VP[4]! * p[1]! + VP[8]! * p[2]! + VP[12]!, y = VP[1]! * p[0]! + VP[5]! * p[1]! + VP[9]! * p[2]! + VP[13]!, ww = VP[3]! * p[0]! + VP[7]! * p[1]! + VP[11]! * p[2]! + VP[15]!;
    return [((x / ww) * 0.5 + 0.5) * w, (1 - ((y / ww) * 0.5 + 0.5)) * h];
  }

  move(q: Sample, p: Sample, v: number) {
    if (v > 1800 && this.sim.cut(q, p)) this.events.push({ node: null, mag: 3 });
    const hit = this.sim.pluck(q, p, v); if (hit) this.events.push(hit);
  }

  press(p: Sample, input: Input) {
    if (this.card) return;
    if (this.bodyScreen && Math.hypot(p.x - this.bodyScreen[0], p.y - this.bodyScreen[1]) < 0.26 * this.S) this.sp.tap();
    else if (!input.reduced) { const hit = this.sim.pluck({ x: p.x - 6, y: p.y - 6 }, p, 900); if (hit) this.events.push(hit); }
  }

  /** Card mode: repairs only while awake, and not before 2.2 s after waking. */
  private allowRepair(input: Input) {
    return !this.card || (input.engaged && this.clock.t - this.wokeAt > 2.2);
  }

  step(input: Input) {
    const { dt, w, h, reduced } = input, sp = this.sp, sim = this.sim;
    this.clock.t += dt;
    if (this.card && input.engaged && !this.engaged) this.wokeAt = this.clock.t;
    this.engaged = input.engaged;
    if (this.card) this.readout = reduced ? (input.engaged ? 1 : 0) : lerp(this.readout, input.engaged ? 1 : 0, follow(8, dt));
    const ptr = input.inside ? input.pointer : null;
    const px = ptr ? clamp((ptr.x / w) * 2 - 1, -1, 1) : 0, py = ptr ? clamp((ptr.y / h) * 2 - 1, -1, 1) : 0;
    this.camAz.set(px * 8 * DEG); this.camEl.set(-py * 3 * DEG); if (reduced) { this.camAz.snap(); this.camEl.snap(); } else { this.camAz.step(dt); this.camEl.step(dt); }
    const { VP, cam, S } = this.camera(w, h);
    for (const ev of this.events) sp.sense(ev.node != null ? sim.rest(ev.node) : this.web.H, ev.mag); this.events.length = 0;
    const bs = this.bodyScreen;
    const wary = !!(ptr && bs && Math.hypot(ptr.x - bs[0], ptr.y - bs[1]) < 0.34 * S && input.speed < 500);
    sp.update(dt, { wary }, reduced, this.allowRepair(input));
    if (!reduced) sim.step(dt);
    for (const s of this.web.segs) if (s.snap > 0) s.snap = Math.max(0, s.snap - dt / 0.4);
    // project the web
    const pr = sim.proj; for (let i = 0; i < this.web.nodes.length; i++) { const p = this.project(VP, sim.pos(i), w, h); pr[2 * i] = p[0]; pr[2 * i + 1] = p[1]; }
    const B = sp.matrix(); this.bodyScreen = this.project(VP, M4.apply3(B, [0, -0.03, 0]), w, h);
    // the cursor is a lamp: light falls on the spider from where you are
    let lt: Vec3 = [-0.45, -0.75, 0.6];
    if (ptr) {
      const inv = M4.inv(VP), nx = (ptr.x / w) * 2 - 1, ny = 1 - (ptr.y / h) * 2;
      const a = M4.apply4(inv, [nx, ny, -1, 1]), b = M4.apply4(inv, [nx, ny, 1, 1]), p0 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], p1 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
      const tt = p0[1]! / (p0[1]! - p1[1]!), q = v3.lerp(p0, p1, tt), c = sp.center(); lt = v3.norm([q[0] - c[0], -0.9, q[2] - c[2]]);
    }
    // The light converges on norm(lt). The prototype measured against lt itself, whose default is
    // not unit length (1.06), so it never settled without a pointer; the drawing is unchanged.
    const lk = reduced ? 1 : 1 - Math.exp(-dt * 5); this.light = v3.norm(v3.lerp(this.light, lt, lk)); this.lightMoving = v3.len(v3.sub(this.light, v3.norm(lt))) > 2e-3;
    this.VP = VP; this.cam = cam; this.B = B;
  }

  draw(input: Input) {
    const r = this.r; if (!r) return;
    const { w, h, dpr } = input, sp = this.sp, B = this.B;
    const items: Item[] = STRUCTURE.concat(BODY.map(([scale, off, tone, sat, ramp, pattern]) => ({ mesh: "sphere" as const, model: B, scale, off, tone, sat, ramp, pattern })));
    const R = LEG_R.map((x) => x * SC * (this.card ? 1.45 : 1));
    for (const L of sp.legs) { const [H, K, A, F] = sp.legJoints(L, B); items.push(limb(H, K, R[0]!), limb(K, A, R[1]!), limb(A, F, R[2]!, 0.55)); }
    for (const s of [-1, 1]) {
      const a = M4.apply3(B, [s * 0.014, 0.07, 0.008]), b = M4.apply3(B, [s * 0.03, 0.1, 0.026]), c = M4.apply3(B, [s * 0.022, 0.124, 0.016]);
      items.push(limb(a, b, 0.0055 * SC), limb(b, c, 0.0045 * SC));
    }
    const { palette } = this.host;
    const lines: LinesParams = { spacing: (this.card ? 2.5 : 3) * dpr, bloom: 0.3, bloomLod: this.card ? 2.6 : 3.4, origin: this.card ? this.cv.width / 2 : 0, ink: palette.ink, bg: palette.ground, ramp: this.ramp };
    r.draw({ VP: this.VP, cam: this.cam, items, light: this.light, fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)) }, this.cv, lines);
    this.annotate(input);
  }

  private annotate(input: Input) {
    const { w, h, reduced } = input, d = input.dpr, VP = this.VP, S = this.S, B = this.B;
    const ptr = input.inside ? input.pointer : null;
    const o = this.o, sp = this.sp, sim = this.sim, web = this.web, P = (p: readonly number[]) => this.project(VP, p, w, h), pr = sim.proj;
    o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, w, h);
    const ob = this.ob; ob.setTransform(d, 0, 0, d, 0, 0); ob.clearRect(0, 0, w, h); ob.lineCap = "round"; ob.lineJoin = "round";
    const { inkRgb, accentRgb } = this.host.palette, { mono: monoFamily, serif } = this.host.fonts;
    const ink = (a: number) => `rgba(${inkRgb},${a})`, yel = (a: number) => `rgba(${accentRgb},${a})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${monoFamily}`;
    const k = clamp(S / 270, 0.55, 1.4);
    o.lineCap = "round"; o.lineJoin = "round";

    // ---- drafting: grid lines, bubbles, dimensions, levels, floor setting-out
    if (!this.card) {
      o.lineWidth = 1; o.strokeStyle = ink(0.07);
      o.beginPath(); for (let x = -1.6; x <= 1.61; x += 0.4) { const a = P([x, -0.85, 0]), b = P([x, 0.95, 0]); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); }
      for (let y = -0.8; y <= 0.81; y += 0.4) { const a = P([-1.75, y, 0]), b = P([1.75, y, 0]); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke();
      o.strokeStyle = ink(0.2); o.setLineDash([10, 3, 2, 3]);
      o.beginPath(); for (const x of [-BAY.col, BAY.col]) { const a = P([x, 0, -0.2]), b = P([x, 0, 2.24]); o.moveTo(a[0], a[1]); o.lineTo(b[0], b[1]); } o.stroke(); o.setLineDash([]);
      o.font = mono(11, 500); o.textAlign = "center"; o.fillStyle = ink(0.6);
      for (const [x, L] of [[-BAY.col, "A"], [BAY.col, "B"]] as const) { const c = P([x, 0, 2.24]); o.strokeStyle = ink(0.4); o.beginPath(); o.arc(c[0], c[1] - 11, 11, 0, 7); o.stroke(); o.fillText(L, c[0], c[1] - 7); }
      // horizontal dimension between the grid lines
      const da = P([-BAY.col, 0, 2.17]), db = P([BAY.col, 0, 2.17]); o.strokeStyle = ink(0.3); o.beginPath(); o.moveTo(da[0], da[1]); o.lineTo(db[0], db[1]);
      for (const q of [da, db]) { o.moveTo(q[0] - 4, q[1] + 4); o.lineTo(q[0] + 4, q[1] - 4); } o.stroke();
      o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText("4 050", (da[0] + db[0]) / 2, (da[1] + db[1]) / 2 - 5);
      // vertical dimension, floor to underside of beam
      const va = P([-1.62, 0, 0]), vb = P([-1.62, 0, BAY.underside]); o.beginPath(); o.moveTo(va[0], va[1]); o.lineTo(vb[0], vb[1]);
      for (const q of [va, vb]) { o.moveTo(q[0] - 4, q[1] + 4); o.lineTo(q[0] + 4, q[1] - 4); } o.stroke();
      o.save(); o.translate(va[0] - 6, (va[1] + vb[1]) / 2); o.rotate(-Math.PI / 2); o.fillText("2 850", 0, 0); o.restore();
      // levels
      o.textAlign = "left";
      for (const [z, txt] of [[0, "±0.000 FFL"], [BAY.underside, "+2.850 U/S BEAM"]] as const) {
        const q = P([1.52, 0, z]); o.strokeStyle = ink(0.35);
        o.beginPath(); o.moveTo(q[0], q[1]); o.lineTo(q[0] - 5, q[1] - 7); o.lineTo(q[0] + 5, q[1] - 7); o.closePath(); o.stroke();
        o.fillStyle = ink(0.45); o.fillText(txt, q[0] + 9, q[1] - 1);
      }
    }

    // ---- silk
    type Line = [number, number, number, number];
    const G = 0.7 + this.camAz.x * 3;
    const buckets: Record<"moor" | "frame" | "radius" | "hub" | "spiral" | "glint" | "stab" | "fading" | "laying", Line[]> = { moor: [], frame: [], radius: [], hub: [], spiral: [], glint: [], stab: [], fading: [], laying: [] };
    const hot: Line[][] = [[], [], []];
    let fadeA = 1;
    const spinS = P(M4.apply3(B, [0, -0.165, 0])), layS = sp.laying >= 0 ? web.segs[sp.laying] : null;
    for (const s of web.segs) {
      if (s.built <= 0 && s.snap <= 0) continue;
      let ax = pr[2 * s.a]!, ay = pr[2 * s.a + 1]!, bx = pr[2 * s.b]!, by = pr[2 * s.b + 1]!;
      if (s.built <= 0) { const q = s.snap * 0.5; buckets[s.type === "stab" ? "stab" : "radius"].push([ax, ay, lerp(ax, bx, q), lerp(ay, by, q)], [bx, by, lerp(bx, ax, q), lerp(by, ay, q)]); continue; }
      if (s.built < 1) {
        if (s.from === s.b) { [ax, ay, bx, by] = [bx, by, ax, ay]; }
        if (s === layS) { bx = spinS[0]; by = spinS[1]; } else { bx = lerp(ax, bx, s.built); by = lerp(ay, by, s.built); }
        buckets.laying.push([ax, ay, bx, by]); continue;
      }
      if (s.fade > 0) { fadeA = 1 - s.fade; buckets.fading.push([ax, ay, bx, by]); continue; }
      let key: keyof typeof buckets = s.type; if (key === "spiral" && Math.abs(Math.sin(Math.atan2(by - ay, bx - ax) - G)) < 0.16) key = "glint";
      buckets[key].push([ax, ay, bx, by]);
      const ea = s.a * 3, eb = s.b * 3, V = sim.v, e = Math.abs(V[ea]!) + Math.abs(V[ea + 1]!) + Math.abs(V[ea + 2]!) + Math.abs(V[eb]!) + Math.abs(V[eb + 1]!) + Math.abs(V[eb + 2]!);
      if (e > 0.16) hot[e > 0.7 ? 2 : e > 0.32 ? 1 : 0]!.push([ax, ay, bx, by]);
    }
    const stroke = (list: Line[], style: string, lw: number) => { if (!list.length) return; ob.strokeStyle = style; ob.lineWidth = lw; ob.beginPath(); for (const [a, b, c, e] of list) { ob.moveTo(a, b); ob.lineTo(c, e); } ob.stroke(); };
    stroke(buckets.moor, ink(0.42), 0.9 * k); stroke(buckets.frame, ink(0.6), 1.05 * k); stroke(buckets.radius, ink(0.44), 0.8 * k); stroke(buckets.hub, ink(0.5), 0.7 * k);
    stroke(buckets.spiral, ink(0.3), 0.7 * k); stroke(buckets.glint, ink(0.72), 0.8 * k); stroke(buckets.fading, ink(0.35 * fadeA), 0.7 * k);
    stroke(buckets.stab, "rgba(255,240,196,0.72)", 1.7 * k); stroke(buckets.laying, yel(0.85), 0.9 * k);
    hot.forEach((l, i) => stroke(l, yel([0.28, 0.5, 0.8][i]!), (0.9 + i * 0.25) * k));

    // ---- dragline (behind the engraving)
    if (sp.dropS || sp.drop.x < -0.005) { const a = P(sim.pos(web.hub)), b = P(M4.apply3(B, [0, -0.16, 0])); ob.strokeStyle = ink(0.75); ob.lineWidth = 0.9; ob.beginPath(); ob.moveTo(a[0], a[1]); ob.lineTo(b[0], b[1]); ob.stroke(); }

    // ---- setting-out: come close and each foot is surveyed where it grips the silk; a plumb line drops from the body
    const bs0 = this.bodyScreen, close = !!(ptr && bs0 && Math.hypot(ptr.x - bs0[0], ptr.y - bs0[1]) < 0.75 * S) && sp.onWeb && !this.card;
    this.instr = reduced ? (close ? 1 : 0) : lerp(this.instr, close ? 1 : 0, follow60(0.12, input.dt));
    if (this.instr > 0.01 && bs0) {
      o.save(); o.globalAlpha = this.instr; o.font = mono(9.5, 500); o.lineWidth = 1;
      sp.legs.forEach((L) => {
        const F = P(sp.legJoints(L, B)[3]), tag = (L.side < 0 ? "L" : "R") + (L.k + 1), right = F[0] >= bs0[0];
        o.strokeStyle = yel(0.85); o.beginPath(); o.arc(F[0], F[1], 4, 0, 7); o.moveTo(F[0] - 7, F[1]); o.lineTo(F[0] + 7, F[1]); o.moveTo(F[0], F[1] - 7); o.lineTo(F[0], F[1] + 7); o.stroke();
        o.fillStyle = ink(0.7); o.textAlign = right ? "left" : "right"; o.fillText(tag, F[0] + (right ? 9 : -9), F[1] - 6);
      });
      const c = sp.center(), top = P(c), foot = P([c[0], c[1], 0]);
      o.strokeStyle = ink(0.4); o.setLineDash([3, 4]); o.beginPath(); o.moveTo(top[0], top[1]); o.lineTo(foot[0], foot[1]); o.stroke(); o.setLineDash([]);
      o.fillStyle = yel(0.85); o.beginPath(); o.moveTo(foot[0] - 4, foot[1] - 9); o.lineTo(foot[0] + 4, foot[1] - 9); o.lineTo(foot[0], foot[1]); o.closePath(); o.fill();
      o.strokeStyle = ink(0.9); o.beginPath(); o.arc(top[0], top[1], 5, 0, 7); o.stroke(); o.fillStyle = ink(0.9); o.beginPath(); o.moveTo(top[0], top[1]); o.arc(top[0], top[1], 5, -Math.PI / 2, 0); o.lineTo(top[0], top[1]); o.arc(top[0], top[1], 5, Math.PI / 2, Math.PI); o.fill();
      o.fillStyle = ink(0.6); o.textAlign = "left"; o.fillText(`C.O.G. +${(c[2] * 1.5).toFixed(3)}`, foot[0] + 8, foot[1] - 2);
      o.restore();
    }

    // ---- pointer: a probe, yellow when it is on the silk
    let nearSeg = Infinity;
    if (ptr) {
      const p = ptr;
      for (let i = 0; i < web.nodes.length; i += 1) { const dd = Math.hypot(pr[2 * i]! - p.x, pr[2 * i + 1]! - p.y); if (dd < nearSeg) nearSeg = dd; }
      this.near = nearSeg < 0.6 * S;
      const on = nearSeg < 10; o.strokeStyle = on ? yel(0.95) : ink(0.85); o.lineWidth = 1;
      o.beginPath(); o.arc(p.x, p.y, 4.5, 0, 7); o.stroke(); o.beginPath();
      for (const [ux, uy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { o.moveTo(p.x + ux * 7, p.y + uy * 7); o.lineTo(p.x + ux * 11, p.y + uy * 11); } o.stroke();
    } else this.near = false;

    if (this.card) {
      // The readout shows only while awake: the still (one image for every card width) carries no label.
      if (this.readout >= 0.01) { o.fillStyle = ink(READOUT_ALPHA * this.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(this.stateText(), w - this.inset, h - 14); o.textAlign = "left"; }
      return;
    }

    // ---- labels where you look
    const cands: Array<[Key, Vec2, number]> = [];
    if (ptr && !sp.busy) {
      const p = ptr, near = (q: Vec2) => Math.hypot(q[0] - p.x, q[1] - p.y);
      const add = (key: Key, world: readonly number[]) => { const q = P(world); cands.push([key, q, near(q)]); };
      add("hub", sim.pos(web.hub)); const sg = web.segs[web.stabGroups[0]![5]!]!; add("stab", v3.lerp(sim.pos(sg.a), sim.pos(sg.b), 0.5));
      add("ceph", M4.apply3(B, [0, 0.03, 0.02])); add("abd", M4.apply3(B, [0, -0.1, 0.05])); add("spin", M4.apply3(B, [0, -0.165, 0.01])); add("leg", sp.legJoints(sp.legs[4]!, B)[3]);
      let an: [Key, Vec2, number] | null = null; for (const i of web.anchors) { const q: Vec2 = [pr[2 * i]!, pr[2 * i + 1]!], dd = near(q); if (!an || dd < an[2]) an = ["anchor", q, dd]; } if (an) cands.push(an);
      for (const type of ["radius", "spiral", "frame", "moor"] as const) {
        let best: [Key, Vec2, number] | null = null;
        for (const s of web.segs) { if (s.type !== type || s.built < 1) continue; const q: Vec2 = [(pr[2 * s.a]! + pr[2 * s.b]!) / 2, (pr[2 * s.a + 1]! + pr[2 * s.b + 1]!) / 2], dd = near(q); if (!best || dd < best[2]) best = [type, q, dd]; }
        if (best) cands.push(best);
      }
    }
    cands.sort((a, b) => a[2] - b[2]); const show = new Map(cands.filter((c) => c[2] < 0.3 * S).slice(0, 3).map((c) => [c[0], c[1]] as const));
    const hubS: Vec2 = [pr[2 * web.hub]!, pr[2 * web.hub + 1]!], placed: { l: number[]; r: number[] } = { l: [], r: [] };
    const fl = follow60(0.14, input.dt);
    KEYS.forEach((key, idx) => {
      const shown = show.get(key); if (shown) this.lastLabelPos = { ...this.lastLabelPos, [key]: shown };
      this.labels[key] = reduced ? (shown ? 1 : 0) : lerp(this.labels[key], shown ? 1 : 0, fl); const a = this.labels[key]; if (a < 0.01) return;
      const p = shown || this.lastLabelPos[key]; if (!p) return;
      let dx = p[0] - hubS[0], dy = p[1] - hubS[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; if (l < 4) { dx = 0.7; dy = -0.7; }
      const right = dx >= 0, ex = p[0] + dx * 40; let ey = p[1] + dy * 40; const col = placed[right ? "r" : "l"]; for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34; col.push(ey);
      const lx = ex + (right ? 26 : -26);
      o.globalAlpha = a; o.strokeStyle = ink(0.55); o.lineWidth = 1; o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
      o.fillStyle = ink(0.95); o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill(); o.textAlign = right ? "left" : "right";
      o.font = `italic 400 17px ${serif}`; o.fillText(NAMES[key], lx + (right ? 6 : -6), ey + 5);
      o.fillStyle = ink(0.45); o.font = mono(9.5); o.fillText(`02.${String(idx + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
      o.textAlign = "left"; o.globalAlpha = 1;
    });

    // ---- caption and readouts
    o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${serif}`; o.fillText("Fig. 02, Argiope fabricatrix", 30, h - 46);
    o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MORAD ROBOTICS · SPECIMEN 02 · BAY A–B" : "MORAD ROBOTICS · SPECIMEN 02", 30, h - 26);
    const rows: Array<[string, number, number]> = [[this.stateText(), 0.88, 500], [`WEB ${Math.round(sim.integrity() * 100)}% · ${web.radii.length} RADII`, 0.55, 400], [`SILK ${sim.silk().toFixed(1)} m · SIM`, 0.55, 400]];
    o.textAlign = "right";
    if (w >= 640) rows.forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
    else rows.slice(0, 2).forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
    o.textAlign = "left";
  }

  private stateText() {
    const sp = this.sp;
    if (sp.rebuild && sp.state === "REBUILDING") { const W = this.web, n = W.spiralSegs.filter((i) => W.segs[i]!.built >= 1).length; return `REBUILDING ${Math.round((n / sp.rebuild.total) * 100)}%`; }
    return sp.state;
  }

  settled(input: Input) {
    const ptrIn = input.inside && !!input.pointer;
    // Reduced motion: the readout snaps with the pose, so one drawn frame per change is enough.
    if (input.reduced) return !this.sp.busy && KEYS.every((k) => this.labels[k] < 0.01 || this.labels[k] > 0.99);
    if (this.card && this.readout >= 0.01) return false;
    if (this.web.segs.some((s) => s.snap > 0 || s.fade > 0)) return false;
    // The prototype's wall clock let a pending repair start after the loop slept; on the sim clock the loop must keep running until it does.
    if (!this.sp.busy && this.repairPending(input)) return false;
    return this.sp.settled() && !this.lightMoving && this.instr < 0.01 && this.sim.energy < 6e-3 && this.camAz.settled() && this.camEl.settled() && KEYS.every((k) => this.labels[k] < 0.01) && !(ptrIn && this.near);
  }

  /** Broken silk waiting out its delay, with a repair allowed once the delay is over. */
  private repairPending(input: Input) {
    if (this.card && !input.engaged) return false;
    return this.web.segs.some((s) => s.built < 1 && (s.type === "spiral" || s.type === "stab"));
  }

  rest() {
    if (this.card) this.sp.abandon();
  }

  idle() {
    if (this.card) return null;
    return { after: 5000 + this.rand() * 4000, run: () => this.sp.ambient() };
  }

  focusPoint(w: number, h: number) {
    const S = this.scale(w, h);
    return { x: clamp(w / 2 - 1.0 * S, 8, w - 8), y: clamp(h / 2 - 0.9 * S, 8, h - 8) };
  }

  destroy() {
    this.r?.dispose();
    this.r = null;
  }
}

const factory: CreatureFactory = (host) => new SpiderCreature(host);
export default factory;
