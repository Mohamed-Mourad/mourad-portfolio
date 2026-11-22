/*
  The butterfly (Studio): the prototype's Specimen (camera, input mapping, annotations) as a
  Creature for the engine's host. Spec: experiments/creatures/butterfly/index.html; card-mode
  changes: docs/design/morad-com/05-creatures-in-cards.md, "Changed from the prototypes".
*/
import { DEG, M4, Spring, clamp, follow, follow60, lerp, prng, v3, type Mat4, type Vec3 } from "../engine/math";
import { READOUT_ALPHA, type Creature, type CreatureFactory, type Host, type Input, type Sample } from "../engine/types";
import { ANATOMY, PAINT_RAND_CALLS } from "./anatomy";
import { Renderer, type Scene } from "./renderer";
import { Butterfly, REST_Z, type Threat } from "./sim";

class ButterflySpecimen implements Creature {
  readonly ok: boolean;
  readonly glCanvas: HTMLCanvasElement | null;
  /** The butterfly starts perched; the hindwing spring eases from 78° to its 77° rest target. */
  readonly primeSteps: number;
  private compact: boolean;
  private host: Host;
  private rand: () => number;
  private o: CanvasRenderingContext2D | null;
  private r: Renderer | null = null;
  private b: Butterfly;
  private camAz = new Spring(0, 3, 1);
  private camEl = new Spring(0, 3, 1);
  private view = new Spring(1, 1.7, 1);
  private labels = ANATOMY.map(() => 0);
  /** The creature's own clock (s): the tap sun runs on it, so ?fixed and virtual time hold. */
  private clock = 0;
  private tapSunUntil = 0;
  private threat: { kind: Threat; at: number } | null = null;
  private bodyScreen: Vec3 | null = null;
  private S = 0;
  private inset: number;
  /** Card mode: the state readout shows only while engaged (the still carries no label). */
  private readout = 0;
  // what drawing needs, stored by step()
  private scene: Scene | null = null;
  private sunPresent = false;
  private pointer: Sample | null = null;

  constructor(host: Host) {
    this.host = host;
    this.compact = host.mode === "card";
    this.rand = prng(7);
    // The prototype's card drew from the one shared stream after the stage painted both its wings.
    if (this.compact) for (let i = 0; i < 2 * PAINT_RAND_CALLS; i++) this.rand();
    const cv = host.canvas(), ov = host.canvas();
    this.o = ov.getContext("2d");
    this.inset = parseFloat(getComputedStyle(host.el).getPropertyValue("--creature-inset")) || 16;
    const gl = cv.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    let ok = !!gl && !!this.o;
    if (gl && ok) {
      try {
        this.r = new Renderer(gl, cv, this.rand, host.palette);
      } catch {
        ok = false;
      }
    }
    this.ok = ok;
    this.glCanvas = gl ? cv : null;
    this.b = new Butterfly(this.compact ? { x: 1.0, y: 0.32, z: 0.5 } : { x: 1.45, y: 0.55, z: 0.75 }, this.rand, !this.compact);
    this.primeSteps = 120;
  }

  private camera(w: number, h: number) {
    const S = this.compact ? h * 0.42 : Math.min(w * 0.33, h * 0.36);
    const D = 4.2, f = S * D, fovy = 2 * Math.atan(h / 2 / f);
    const vw = clamp(this.view.x, 0, 1), ease = vw * vw * (3 - 2 * vw);
    const az = lerp(0, 90 * DEG, ease) + this.camAz.x, el = lerp((this.compact ? 60 : 56) * DEG, (this.compact ? 12 : 14) * DEG, ease) + this.camEl.x * (1 - ease);
    const eye: Vec3 = [D * Math.cos(el) * Math.sin(az), -D * Math.cos(el) * Math.cos(az), D * Math.sin(el)];
    const ctr: Vec3 = [0, lerp(this.compact ? -0.08 : -0.16, -0.1, ease), lerp(0, this.compact ? 0.38 : 0.44, ease)];
    const V = M4.lookAt(v3.add(eye, ctr), ctr, [0, 0, 1]); const Pm = M4.persp(fovy, w / h, 0.1, 50);
    return { VP: M4.mul(Pm, V), cam: v3.add(eye, ctr), S };
  }
  private project(VP: Mat4, p: readonly number[], w: number, h: number): Vec3 {
    const c = M4.apply(VP, p);
    return [((c[0] / c[3]) * 0.5 + 0.5) * w, (1 - ((c[1] / c[3]) * 0.5 + 0.5)) * h, c[3]];
  }
  private toPlate(VP: Mat4, x: number, y: number, w: number, h: number): Vec3 | null {
    const inv = M4.inv(VP); const nx = (x / w) * 2 - 1, ny = 1 - (y / h) * 2;
    const a = M4.apply(inv, [nx, ny, -1]), b = M4.apply(inv, [nx, ny, 1]);
    const p0 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]] as const, p1 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]] as const;
    if (p1[2] > p0[2] - 1e-4) return null; // the ray never reaches the ground (low camera, cursor above the horizon)
    const t = p0[2] / (p0[2] - p1[2]); let gx = lerp(p0[0], p1[0], t), gy = lerp(p0[1], p1[1], t); const r = Math.hypot(gx, gy);
    if (r > 3) { gx *= 3 / r; gy *= 3 / r; }
    return [gx, gy, 0];
  }

  move(q: Sample, p: Sample, v: number) {
    // threat: how close did this stroke pass to the body, and how fast?
    const bs = this.bodyScreen;
    if (bs && this.S) {
      const dx = p.x - q.x, dy = p.y - q.y, L2 = dx * dx + dy * dy || 1;
      const k = clamp(((bs[0] - q.x) * dx + (bs[1] - q.y) * dy) / L2, 0, 1), dmin = Math.hypot(q.x + dx * k - bs[0], q.y + dy * k - bs[1]) / this.S;
      if (dmin < 0.8 && v > 650) this.threat = { kind: "flee", at: p.t };
      else if (dmin < 1.4 && v > 450 && !this.threat) this.threat = { kind: "startle", at: p.t };
    }
  }

  press(p: Sample, _input: Input, pointerType: string) {
    if (this.compact) return;
    if (pointerType !== "mouse") this.tapSunUntil = this.clock + 3.5;
    const bs = this.bodyScreen;
    if (bs && Math.hypot(p.x - bs[0], p.y - bs[1]) < 0.62 * this.S) this.b.warn();
  }

  step(input: Input) {
    const { dt, w, h, reduced } = input, b = this.b, ptr = input.pointer, inside = input.inside;
    // camera parallax follows the pointer a little
    const px = ptr && inside ? clamp((ptr.x / w) * 2 - 1, -1, 1) : 0, py = ptr && inside ? clamp((ptr.y / h) * 2 - 1, -1, 1) : 0;
    if (!reduced) { this.camAz.set(px * 7 * DEG); this.camEl.set(-py * 4 * DEG); this.camAz.step(dt); this.camEl.step(dt); }
    const tapSun = this.clock < this.tapSunUntil;
    // resting is shown side-on; basking and flight from above
    const restView = !b.flying && !(inside || tapSun) && !b.display && b.sun.x < 0.6;
    this.view.set(restView ? 1 : 0);
    if (reduced) { this.view.x = this.view.target; this.view.v = 0; } else this.view.step(dt);
    const { VP, cam, S } = this.camera(w, h);
    this.S = S;
    const sunPresent = inside || tapSun;
    const sunPlate = ptr && sunPresent ? this.toPlate(VP, ptr.x, ptr.y, w, h) : null;
    const bs = this.project(VP, b.pos, w, h);
    this.bodyScreen = bs;
    const cursorDist = ptr && sunPresent ? Math.hypot(ptr.x - bs[0], ptr.y - bs[1]) / S : 9;
    const threat = this.threat && performance.now() - this.threat.at < 250 ? this.threat.kind : null;
    this.threat = null;
    b.update(dt, { sunPresent, sunPlate, cursorDist, speed: input.speed, threat }, reduced);
    this.clock += dt;
    if (this.compact) this.readout = reduced ? (input.engaged ? 1 : 0) : lerp(this.readout, input.engaged ? 1 : 0, follow(8, dt));
    const lightAmt = clamp(b.sun.x, 0, 1);
    const light: Vec3 = sunPlate ? [sunPlate[0], sunPlate[1], 2.2] : [0.5, 0.4, 3];
    let sd = v3.norm(v3.sub(light, b.pos));
    if (sd[2] < 0.74) { sd = v3.norm([sd[0], sd[1], 0]); sd = v3.norm([sd[0] * 0.67, sd[1] * 0.67, 0.74]); }
    this.sunPresent = sunPresent;
    this.pointer = ptr;
    const canvasW = this.glCanvas?.width ?? w * input.dpr;
    this.scene = {
      b, VP, cam, light, sunDir: sd, lightAmt,
      fw: Math.max(1, Math.round(w)), fh: Math.max(1, Math.round(h)),
      spacing: (this.compact ? 2.5 : 3) * input.dpr, plate: this.compact ? 0.028 : 0.06, plateFade: this.compact ? 1 : 0, bloomLod: this.compact ? 2.8 : 3.6,
      origin: this.compact ? canvasW / 2 : 0, aspect: w / h,
    };
  }

  draw(input: Input) {
    if (!this.r || !this.scene) return;
    this.r.draw(this.scene);
    this.annotate(input, this.scene.VP, this.S, this.sunPresent, this.scene.lightAmt, this.scene.cam);
  }

  settled(input: Input) {
    const b = this.b;
    // Reduced motion: the readout snaps with the pose, so one drawn frame per change is enough.
    if (input.reduced) return b.flash <= 0 && !b.display;
    if (this.compact && this.readout >= 0.01) return false;
    if (this.sunPresent || b.flying || b.sun.x > 2e-3 || b.flash > 0 || b.display || b.t < b.peekUntil || b.t < b.alertUntil || b.t < b.settleUntil) return false;
    return [b.thF, b.thH, b.yaw, b.pitch, b.roll, b.ant, this.camAz, this.camEl, this.view].every((s) => s.settled()) && this.labels.every((a) => a < 0.01);
  }

  rest() {}

  idle() {
    if (this.compact) return null;
    const b = this.b;
    return { after: 4000 + this.rand() * 4000, run: () => { if (!b.flying && b.sun.x < 0.05) b.peekUntil = b.t + 0.9; } };
  }

  focusPoint(w: number, h: number) {
    const { VP, S } = this.camera(w, h);
    const bs = this.project(VP, this.b.pos, w, h);
    return { x: bs[0] + 0.55 * S, y: bs[1] - 0.45 * S };
  }

  private annotate(input: Input, VP: Mat4, S: number, sunPresent: boolean, lightAmt: number, cam: Vec3) {
    const o = this.o!, { w, h, dpr: d, reduced, dt } = input, b = this.b, B = b.bodyMatrix(), P = (p: readonly number[]) => this.project(VP, p, w, h);
    const { inkRgb } = this.host.palette, { mono: monoFamily, serif } = this.host.fonts;
    o.setTransform(d, 0, 0, d, 0, 0); o.clearRect(0, 0, w, h);
    const ink = (a: number) => `rgba(${inkRgb},${a})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${monoFamily}`;
    o.lineWidth = 1;
    const Bi = M4.inv(B), toL = (p: readonly number[]): Vec3 => M4.apply3(Bi, p), camL = toL(cam);
    // stroke a 3D polyline, skipping the stretches hidden behind a wing or the body
    const strokeSeen = (pts: readonly Vec3[], alpha: number, lw: number) => {
      o.strokeStyle = ink(alpha); o.lineWidth = lw; o.lineCap = "round"; o.beginPath(); let pen = false, last: Vec3 | null = null;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i]!, c = pts[i + 1]!, mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
        if (b.occluded(camL, toL(mid))) { pen = false; continue; }
        const A = P(a), C = P(c); if (!pen) { o.moveTo(A[0], A[1]); pen = true; } o.lineTo(C[0], C[1]); last = C;
      }
      o.stroke(); o.lineWidth = 1; o.lineCap = "butt"; return last;
    };
    const seg = (a: Vec3, c: Vec3, n: number) => Array.from({ length: n + 1 }, (_, i): Vec3 => [lerp(a[0], c[0], i / n), lerp(a[1], c[1], i / n), lerp(a[2], c[2], i / n)]);
    // legs: fine hairlines, perched only
    const legA = clamp(1 - (b.pos[2] - REST_Z) * 12, 0, 1);
    if (legA > 0.02) {
      const F = M4.mul(M4.T(b.pos[0], b.pos[1], 0), M4.rz(b.yaw.x));
      for (const side of [-1, 1]) for (const [yh, fy] of [[0.06, 0.12], [0.03, 0.02], [0.0, -0.08]] as const) {
        const hip = M4.apply3(B, [side * 0.012, yh, 0.012]), foot = M4.apply3(F, [side * 0.1, fy, 0]);
        const knee: Vec3 = [lerp(hip[0], foot[0], 0.55), lerp(hip[1], foot[1], 0.5), Math.max(hip[2], 0.04) + 0.025];
        strokeSeen([...seg(hip, knee, 6), ...seg(knee, foot, 6).slice(1)], 0.3 * legA, 0.8);
      }
    }
    // antennae: slender, clubbed
    const sway = reduced ? 0 : Math.sin(b.t * 1.1) * 0.015;
    for (const side of [-1, 1]) {
      const sp = 0.08 + b.ant.x * 0.1;
      const q0: Vec3 = [side * 0.01, 0.135, 0.046], q1: Vec3 = [side * (0.025 + sp * 0.35), 0.24, 0.1], q2: Vec3 = [side * (0.03 + sp + sway * side), 0.34, 0.14 + b.ant.x * 0.04];
      const pts = Array.from({ length: 15 }, (_, i) => { const s = i / 14, m = 1 - s; return M4.apply3(B, [0, 1, 2].map((k) => m * m * q0[k]! + 2 * m * s * q1[k]! + s * s * q2[k]!)); });
      const tip = strokeSeen(pts, 0.75, 1);
      if (tip && !b.occluded(camL, q2)) { o.fillStyle = ink(0.9); o.beginPath(); o.arc(tip[0], tip[1], Math.max(1.4, S * 0.006), 0, 7); o.fill(); }
    }
    // altitude: a drafting drop-line from the body to its shadow
    const alt = b.pos[2] - REST_Z;
    if (alt > 0.03) {
      const top = P(b.pos), foot = P([b.pos[0], b.pos[1], 0]);
      o.strokeStyle = ink(0.32); o.setLineDash([2, 4]); o.beginPath(); o.moveTo(top[0], top[1]); o.lineTo(foot[0], foot[1]); o.stroke(); o.setLineDash([]);
      o.beginPath(); o.moveTo(foot[0] - 5, foot[1]); o.lineTo(foot[0] + 5, foot[1]); o.stroke();
      if (!this.compact) { o.fillStyle = ink(0.6); o.font = mono(10.5); o.fillText(`ALT ${alt.toFixed(2)}`, foot[0] + 9, foot[1] + 4); }
    }
    // the sun
    const bs = this.bodyScreen!;
    if (this.pointer && sunPresent && lightAmt > 0.05) {
      const p = this.pointer; o.save(); o.globalAlpha = lightAmt;
      o.strokeStyle = ink(0.18); o.setLineDash([2, 5]); o.beginPath(); o.moveTo(bs[0], bs[1]); o.lineTo(p.x, p.y); o.stroke(); o.setLineDash([]);
      o.strokeStyle = ink(0.9); o.beginPath(); o.arc(p.x, p.y, 5, 0, 7); o.stroke();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + b.t * 0.3; o.beginPath(); o.moveTo(p.x + Math.cos(a) * 8, p.y + Math.sin(a) * 8); o.lineTo(p.x + Math.cos(a) * 12, p.y + Math.sin(a) * 12); o.stroke(); }
      o.restore();
    }
    if (this.compact) {
      if (this.readout >= 0.01) { o.fillStyle = ink(READOUT_ALPHA * this.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(b.state, w - this.inset, h - 14); o.textAlign = "left"; }
      return;
    }

    // crop marks
    o.strokeStyle = ink(0.26); const m = 18, L = 14;
    for (const [x, y, sx, sy] of [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]] as const) { o.beginPath(); o.moveTo(x, y + sy * L); o.lineTo(x, y); o.lineTo(x + sx * L, y); o.stroke(); }

    // anatomy annotates itself where you look (perched, pointer near)
    const wpts = ANATOMY.map((a) => (a.part === "body" ? M4.apply(B, a.p) : b.wingPoint(a.part, a.u, a.v, 1, B))), pts = wpts.map(P);
    const seen = wpts.map((q, i) => ANATOMY[i]!.part === "body" || !b.occluded(camL, toL(q), false));
    const ptr = this.pointer;
    const near = pts.map((p, i): [number, number] => [i, ptr && sunPresent && !b.flying && seen[i] ? Math.hypot(p[0] - ptr.x, p[1] - ptr.y) : 1e9]).sort((x, y) => x[1] - y[1]);
    const show = new Set(near.filter(([, dd]) => dd < 0.38 * S).slice(0, 3).map(([i]) => i));
    const placed: { l: number[]; r: number[] } = { l: [], r: [] };
    const order = pts.map((_, i) => i).sort((x, y) => pts[x]![1] - pts[y]![1]);
    // prototype: lerp 0.14 per frame
    const kl = reduced ? 1 : follow60(0.14, dt);
    order.forEach((i) => {
      const p = pts[i]!; this.labels[i] = lerp(this.labels[i]!, show.has(i) ? 1 : 0, kl); const a = this.labels[i]!; if (a < 0.01) return;
      const dir = v3.norm([p[0] - bs[0], p[1] - bs[1], 0]), ex = p[0] + dir[0] * 46, right = dir[0] >= 0; let ey = p[1] + dir[1] * 46;
      const col = placed[right ? "r" : "l"]; for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34; col.push(ey);
      const lx = ex + (right ? 28 : -28);
      o.globalAlpha = a; o.strokeStyle = ink(0.55); o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
      o.fillStyle = ink(0.95); o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill();
      o.textAlign = right ? "left" : "right";
      o.font = `italic 400 17px ${serif}`; o.fillText(ANATOMY[i]!.name, lx + (right ? 6 : -6), ey + 5);
      o.fillStyle = ink(0.45); o.font = mono(9.5); o.fillText(`01.${String(i + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
      o.textAlign = "left"; o.globalAlpha = 1;
    });

    // caption and live readouts
    o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${serif}`; o.fillText("Fig. 01, Lepidoptera lineata", 30, h - 46);
    o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MORAD STUDIO · SPECIMEN 01 · ENGRAVED IN LINES" : "MORAD STUDIO · SPECIMEN 01", 30, h - 26);
    const open = (a: number) => Math.round(90 - a / DEG);
    const rows: Array<[string, number, number]> = [[b.state, 0.88, 500], [`FORE ${open(b.thF.x)}° · HIND ${open(b.thH.x)}°`, 0.55, 400], [b.flying ? `FLAP ${b.freq.toFixed(1)} Hz` : `BODY ${b.temp.toFixed(1)} °C · SIM`, 0.55, 400]];
    o.textAlign = "right";
    if (w >= 640) rows.forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
    else rows.slice(0, 2).forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
    o.textAlign = "left";
  }

  destroy() {
    this.r?.destroy();
    this.r = null;
  }
}

const butterfly: CreatureFactory = (host) => new ButterflySpecimen(host);
export default butterfly;
