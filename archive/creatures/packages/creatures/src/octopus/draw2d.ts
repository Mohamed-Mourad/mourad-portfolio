/*
  The octopus's 2D layers, ported from the prototype's Specimen.annotate(): under the engraving
  the water (its glow, slow light shafts, distant jellies, marine snow behind the animal); over
  it the snow in front, sand kicked up, ink, plankton sparks, the lantern and its ring, and the
  touch rings; in stage mode the labels, caption and readouts; in card mode only the state
  readout while engaged.
  Card changes (06-creature-worlds.md, section 1): the canvas is the whole card, so the water
  continues up behind the text and darkens there by its own light. The glow and the shafts are
  anchored to the band (where the prototype's slot was) and fade going up; the jellies and the
  snow fade with height in the water; and since the lines pass's limiter does not reach these
  layers, every world mark under a text box is held under that box's luminance cap here
  (`guard`). The lantern is the visitor's light and is not held.
*/
import type { Fonts, Input, Palette, TextLayout } from "../engine/types";
import { READOUT_ALPHA } from "../engine/types";
import { clamp, lerp, sstep, v3, type Mat4, type Vec3 } from "../engine/math";
import { project } from "../engine/math";
import type { Crab } from "./crab";
import { NP, type Octopus } from "./octopus";
import type { Worm } from "./world";

export const NAMES = { mantle: "mantle", eye: "eye", arm: "arm", sucker: "suckers", web: "interbrachial web", jar: "the jar, its den", shell: "scallop shell", crab: "crab", worm: "tube worm" } as const;
export type Key = keyof typeof NAMES;
export const KEYS = Object.keys(NAMES) as Key[];
type Cand = [Key, Vec3, number, string?];
export type LabelState = { alpha: Record<Key, number>; last: Partial<Record<Key, Cand>> };
export type Snow = [number, number, number, number, number][];
const JELLIES: [number, number, number, number, number][] = [[-1.6, 3.2, 1.1, 0.16, 0], [1.4, 2.9, 0.75, 0.12, 2.1], [3.2, 3.8, 1.35, 0.2, 4.2], [-3.4, 3.5, 0.6, 0.14, 1.3]];

/** A box of text with the most a world mark under it may show (its alpha for a near-white mark). */
type Guard = { x0: number; y0: number; x1: number; y1: number; a: number };
/** Pad and soft edge, CSS px: as the lines pass's limiter. */
const PAD = 4, SOFT = 8;
/** The largest alpha a near-white mark may have over the near-black ground and stay under luminance `cap` (sRGB, with room for overlaps). */
const alphaFor = (cap: number) => 0.7 * (Math.pow(cap, 1 / 2.2) - 0.1);

export function guards(layout: TextLayout | null): Guard[] {
  if (!layout) return [];
  const box = (r: { x: number; y: number; w: number; h: number }, cap: number): Guard => ({ x0: r.x - PAD, y0: r.y - PAD, x1: r.x + r.w + PAD, y1: r.y + r.h + PAD, a: alphaFor(cap) });
  const ls = layout.line, x0 = Math.min(...ls.map((r) => r.x)), y0 = Math.min(...ls.map((r) => r.y)), x1 = Math.max(...ls.map((r) => r.x + r.w)), y1 = Math.max(...ls.map((r) => r.y + r.h));
  return [box(layout.name, 0.22), box({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, 0.06), box(layout.host, 0.12)];
}
/** A mark's alpha, held under the cap of any text box it is under (a rectangle of the mark, CSS px). A mark in front of the engraving (`front`) adds to world that may already be at the cap: under a box it fades out. */
function guard(G: Guard[], a: number, x0: number, y0: number, x1 = x0, y1 = y0, front = false) {
  let out = a;
  for (const g of G) {
    const lim = front ? 0 : g.a;
    if (out <= lim) continue;
    const e = Math.max(g.x0 - x1, x0 - g.x1, g.y0 - y1, y0 - g.y1);
    if (e >= SOFT) continue;
    out = Math.min(out, lerp(a, lim, 1 - sstep(0, SOFT, e)));
  }
  return out;
}

export type AnnotateArgs = {
  o: CanvasRenderingContext2D;
  ob: CanvasRenderingContext2D;
  input: Input;
  card: boolean;
  VP: Mat4;
  S: number;
  /** Focal length in px (S·D): world sizes to screen. */
  F: number;
  ctr: Vec3;
  clock: number;
  oc: Octopus;
  crab: Crab;
  worms: Worm[];
  snow: Snow;
  lamp: Vec3 | null;
  lampP: Vec3 | null;
  lampK: number;
  stillT: number;
  headScreen: Vec3;
  anchors: { mantle: Vec3; eye: Vec3; jar: Vec3 };
  labels: LabelState;
  readout: number;
  palette: Palette;
  fonts: Fonts;
};

export function annotate(A: AnnotateArgs) {
  const { o, ob, input, card, VP, F, oc, clock: ck, palette, fonts } = A, { w, h, dpr: d } = input, top = input.band.top, bh = input.band.h;
  const P = (p: readonly number[]) => project(VP, p, w, h);
  const G = card ? guards(input.text.layout) : [];
  for (const c of [o, ob]) { c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = "round"; c.lineJoin = "round"; }
  // the canvas is opaque: the darkest of the world is the ground (06 section 1)
  ob.fillStyle = `rgb(${palette.groundRgb})`; ob.fillRect(0, 0, w, h);
  const ink = (a: number) => `rgba(${palette.inkRgb},${a})`, blue = (a: number) => `rgba(${palette.accentRgb},${a})`, mono = (px: number, wt = 400) => `${wt} ${px}px ${fonts.mono}`;
  // ---- the water: a faint glow from far above, slow shafts of light, jellies drifting in the distance (all under the engraving).
  // Anchored to the band (the prototype's slot: identical in stage mode, where the band is the canvas), fading above it.
  const sg = ob.createLinearGradient(0, top - 0.5 * bh, 0, top + 0.7 * bh);
  sg.addColorStop(0, "rgba(40,70,150,0)"); sg.addColorStop(0.5 / 1.2, "rgba(40,70,150,0.13)"); sg.addColorStop(1, "rgba(40,70,150,0)");
  ob.fillStyle = sg; ob.fillRect(0, 0, w, h);
  for (let i = 0; i < 3; i++) {
    const x0 = w * (0.18 + i * 0.32) + 40 * Math.sin(ck * 0.07 + i * 2), wd = w * (0.06 + 0.02 * Math.sin(ck * 0.11 + i)), sk = w * 0.12, ya = top - 0.6 * bh, yb = top + 0.85 * bh, k = (ya - top) / (0.85 * bh);
    const g = ob.createLinearGradient(0, ya, 0, yb), a = 0.045 + 0.02 * Math.sin(ck * 0.3 + i * 2);
    g.addColorStop(0, "rgba(120,160,255,0)"); g.addColorStop(0.6 / 1.45, `rgba(120,160,255,${a})`); g.addColorStop(1, "rgba(120,160,255,0)");
    ob.fillStyle = g; ob.beginPath(); ob.moveTo(x0 - wd + sk * 0.7 * k, ya); ob.lineTo(x0 + wd + sk * k, ya); ob.lineTo(x0 + wd + sk, yb); ob.lineTo(x0 - wd + sk * 0.7, yb); ob.closePath(); ob.fill();
  }
  for (const [jx, jy, jz, js, ph] of JELLIES) {
    const x = jx + 0.15 * Math.sin(ck * 0.05 + ph), z = jz + 0.12 * Math.sin(ck * 0.09 + ph * 1.3), pu = 0.5 + 0.5 * Math.sin(ck * 1.1 + ph), c = P([x, jy, z]), sc = (js * F) / c[2];
    if (c[0] < -sc * 2 || c[0] > w + sc * 2 || c[1] < -sc * 4 || c[1] > h + sc * 2) continue;
    const bw = sc * (0.85 + 0.15 * pu), bh2 = sc * (0.75 - 0.12 * pu);
    // card: higher in the water, less of the light reaches it
    let a = card ? 0.22 * (1 - sstep(0.6, 1.6, z)) : 0.22;
    a = guard(G, a, c[0] - sc * 1.6, c[1] - sc * 1.6, c[0] + sc * 1.6, c[1] + sc * 2.6);
    if (a < 0.004) continue;
    const gl = ob.createRadialGradient(c[0], c[1], 0, c[0], c[1], sc * 1.6);
    gl.addColorStop(0, `rgba(90,130,255,${a * 0.35})`); gl.addColorStop(1, "rgba(90,130,255,0)"); ob.fillStyle = gl; ob.fillRect(c[0] - sc * 2, c[1] - sc * 2, sc * 4, sc * 4);
    ob.strokeStyle = `rgba(140,175,255,${a})`; ob.lineWidth = 1; ob.beginPath(); ob.ellipse(c[0], c[1], bw, bh2, 0, Math.PI, 2 * Math.PI); ob.quadraticCurveTo(c[0], c[1] + bh2 * 0.25, c[0] - bw, c[1]); ob.stroke();
    for (let k = 0; k < 5; k++) {
      const tx = c[0] + ((k - 2) / 2) * bw * 0.7;
      ob.strokeStyle = `rgba(140,175,255,${a * 0.6})`; ob.beginPath(); ob.moveTo(tx, c[1]);
      for (let s = 1; s <= 8; s++) ob.lineTo(tx + ((Math.sin(ck * 0.8 + ph + s * 0.7 + k) * sc * 0.12 * s) / 8), c[1] + s * sc * 0.32);
      ob.stroke();
    }
  }
  // ---- marine snow: always falling; it sparkles in the lantern's light. Tiled every 5 units across, so wide cards have it too.
  const C = A.ctr, lp = A.lamp ? A.lampP : null, LK = A.lampK;
  for (const [sx, sy, sz, ph, s] of A.snow) {
    const x0 = ((((sx + ck * 0.012 - C[0] + 2.5) % 5) + 5) % 5) - 2.5 + C[0], z = (((sz - ck * 0.018 * s) % 1.7) + 1.7) % 1.7;
    for (let tile = -1; tile <= 1; tile++) {
      if (tile && !card) continue;
      const q: Vec3 = [x0 + tile * 5 + 0.025 * Math.sin(ck * 0.35 * s + ph), sy, z], c = P(q);
      if (c[0] < -4 || c[0] > w + 4 || c[1] < -4 || c[1] > h + 4) continue;
      const lit = lp ? LK * Math.exp(-Math.pow(v3.len(v3.sub(q, lp)), 2) / 0.07) : 0, fog = clamp(1 - (c[2] - 4.5) / 6, 0.1, 1), rr = clamp(((2.6 + lit * 2) / c[2]) * s * 2, 0.4, 2.2);
      let a = (0.05 + 0.18 * s) * fog;
      const front = sy <= oc.p[1] + 0.1;
      if (card) a = guard(G, a * (1 - sstep(1.0, 1.7, z)), c[0], c[1], c[0], c[1], front);
      a += lit * 0.85;
      if (a < 0.004) continue;
      const cx = front ? o : ob;
      cx.fillStyle = `rgba(${(200 + 40 * lit) | 0},${(215 + 30 * lit) | 0},255,${a})`; cx.beginPath(); cx.arc(c[0], c[1], rr, 0, 7); cx.fill();
    }
  }
  // ---- sand kicked up
  for (const g of oc.grains) {
    const q = P(g.p), a = guard(G, 0.5 * clamp(1 - g.life / 3, 0, 1), q[0], q[1], q[0], q[1], true);
    o.fillStyle = `rgba(215,212,200,${a})`; o.beginPath(); o.arc(q[0], q[1], clamp((g.size * 4.5) / q[2], 0.5, 2), 0, 7); o.fill();
  }
  // ---- ink: a dark cloud that hides it for a moment
  for (const k of oc.inks) {
    if (k.life < 0) continue;
    const c = P(k.p), rr = ((k.r0 + k.life * 0.11) * F) / c[2], a = clamp(Math.min(1, k.life * 8) * (1 - k.life / 4.5), 0, 1);
    const g = o.createRadialGradient(c[0], c[1], 0, c[0], c[1], rr);
    g.addColorStop(0, `rgba(6,7,12,${0.95 * a})`); g.addColorStop(0.6, `rgba(8,10,20,${0.75 * a})`); g.addColorStop(1, "rgba(8,10,20,0)");
    o.fillStyle = g; o.beginPath(); o.arc(c[0], c[1], rr, 0, 7); o.fill();
    o.strokeStyle = blue(0.12 * a); o.lineWidth = 1; o.beginPath();
    for (let i = 0; i <= 24; i++) {
      const an = (i / 24) * 6.28, wob = 1 + 0.08 * Math.sin(an * 3 + k.seed + k.life);
      if (i) o.lineTo(c[0] + Math.cos(an) * rr * 0.8 * wob, c[1] + Math.sin(an) * rr * 0.8 * wob); else o.moveTo(c[0] + rr * 0.8 * wob, c[1]);
    }
    o.stroke();
  }
  // ---- bioluminescence: plankton the lantern or the jet disturbed
  for (const s of oc.sparks) {
    const c = P(s.p), k = s.life / s.max, a0 = Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k * 0.3), a = card ? guard(G, a0, c[0], c[1], c[0], c[1], true) : a0;
    o.fillStyle = `rgba(70,130,255,${0.16 * a})`; o.beginPath(); o.arc(c[0], c[1], 4.5 * s.s, 0, 7); o.fill();
    o.fillStyle = `rgba(190,215,255,${0.9 * a})`; o.beginPath(); o.arc(c[0], c[1], 1.1 * s.s, 0, 7); o.fill();
  }
  // ---- the lantern
  if (LK > 0.01 && A.lampP) {
    const c = P(A.lampP), a = LK, rr = (0.42 * F) / c[2];
    const g = o.createRadialGradient(c[0], c[1], 0, c[0], c[1], rr);
    g.addColorStop(0, `rgba(170,200,255,${0.16 * a})`); g.addColorStop(0.35, `rgba(110,150,255,${0.06 * a})`); g.addColorStop(1, "rgba(90,130,255,0)");
    o.fillStyle = g; o.beginPath(); o.arc(c[0], c[1], rr, 0, 7); o.fill();
    o.fillStyle = ink(0.9 * a); o.beginPath(); o.arc(c[0], c[1], 2.2, 0, 7); o.fill(); o.strokeStyle = ink(0.5 * a); o.lineWidth = 1; o.beginPath(); o.arc(c[0], c[1], 9, 0, 7); o.stroke();
    // holding still while it watches: a ring fills, then an arm reaches out to touch the light
    if (oc.state === "CURIOUS" && A.stillT > 0.05 && A.stillT < 0.6) { o.strokeStyle = blue(0.9 * a); o.lineWidth = 1.5; o.beginPath(); o.arc(c[0], c[1], 9, -Math.PI / 2, -Math.PI / 2 + (A.stillT / 0.55) * 2 * Math.PI); o.stroke(); }
  }
  const ta = oc.touchArm;
  if (ta && lp && v3.len(v3.sub(oc.tip(ta), lp)) < 0.08)
    for (let i = 0; i < 5; i++) { const qq = P(ta.pts[NP - 1 - i * 2]!); o.strokeStyle = blue(0.85 - i * 0.12); o.lineWidth = 1; o.beginPath(); o.arc(qq[0], qq[1], 3.2 - i * 0.35, 0, 7); o.stroke(); }
  if (card) {
    // the state readout, only while engaged, at the card's padding
    if (A.readout < 0.01) return;
    const pad = w < 400 ? 16 : 24;
    o.fillStyle = ink(READOUT_ALPHA * A.readout); o.font = mono(10, 500); o.textAlign = "right"; o.fillText(oc.state, w - pad, h - pad); o.textAlign = "left";
    return;
  }
  labels(A, P, ink, mono);
}

function labels(A: AnnotateArgs, P: (p: readonly number[]) => Vec3, ink: (a: number) => string, mono: (px: number, wt?: number) => string) {
  const { o, oc, crab, S, input, fonts, anchors, headScreen: hs, labels: L } = A, { w, h } = input, LK = A.lampK;
  // ---- labels where the light is
  const cands: Cand[] = [];
  if (A.lamp && A.lampP && LK > 0.5 && !(oc.den && oc.den.fast)) {
    const p = P(A.lampP), near = (q: Vec3) => Math.hypot(q[0] - p[0], q[1] - p[1]), add = (k: Key, wpt: readonly number[]) => { const q = P(wpt); cands.push([k, q, near(q)]); };
    add("mantle", anchors.mantle); add("eye", anchors.eye); add("jar", anchors.jar);
    let best: Cand | null = null;
    for (const a of oc.arms) { const q = P(a.pts[12]!), dd = near(q); if (!best || dd < best[2]) best = ["arm", q, dd, a.name]; }
    if (best) cands.push(best);
    let bt: Cand | null = null;
    for (const a of oc.arms) { const q = P(a.pts[NP - 4]!), dd = near(q); if (!bt || dd < bt[2]) bt = ["sucker", q, dd]; }
    if (bt) cands.push(bt);
    add("web", v3.lerp(oc.arms[0]!.pts[3]!, oc.arms[7]!.pts[3]!, 0.5));
    let bp: Cand | null = null;
    for (const q of oc.parts) { if (q.state === "falling") continue; const s = P(q.pos), dd = near(s); if (!bp || dd < bp[2]) bp = ["shell", s, dd]; }
    if (bp) cands.push(bp);
    add("crab", [crab.p[0], crab.p[1], crab.z() + 0.02]);
    let bw: Cand | null = null;
    for (const wm of A.worms) { const s = P(wm.p), dd = near(s); if (!bw || dd < bw[2]) bw = ["worm", s, dd]; }
    if (bw) cands.push(bw);
  }
  cands.sort((a, b) => a[2] - b[2]);
  const show = new Map(cands.filter((c) => c[2] < 0.3 * S).slice(0, 3).map((c) => [c[0], c] as const));
  const placed: { l: number[]; r: number[] } = { l: [], r: [] };
  KEYS.forEach((key, idx) => {
    const shown = show.get(key);
    if (shown) L.last[key] = shown;
    // the prototype eased by 0.14 per 60 Hz frame
    L.alpha[key] = input.reduced ? (shown ? 1 : 0) : lerp(L.alpha[key], shown ? 1 : 0, 1 - Math.pow(1 - 0.14, 60 * input.dt));
    const a = L.alpha[key];
    if (a < 0.01) return;
    const c = L.last[key];
    if (!c) return;
    const p = c[1], ref = key === "crab" || key === "worm" || key === "shell" || key === "jar" ? [p[0] - 10, p[1] + 30] : hs;
    let dx = p[0] - ref[0]!, dy = p[1] - ref[1]!;
    const l = Math.hypot(dx, dy) || 1;
    dx /= l; dy /= l;
    if (l < 4) { dx = 0.7; dy = -0.7; }
    const right = dx >= 0, ex = p[0] + dx * 40;
    let ey = p[1] + dy * 40;
    const col = placed[right ? "r" : "l"];
    for (const y of col) if (Math.abs(ey - y) < 34) ey = y + 34;
    col.push(ey);
    const lx = ex + (right ? 26 : -26), name = key === "arm" ? `arm ${c[3]}` : NAMES[key];
    o.globalAlpha = a; o.strokeStyle = ink(0.55); o.lineWidth = 1; o.beginPath(); o.moveTo(p[0], p[1]); o.lineTo(ex, ey); o.lineTo(lx, ey); o.stroke();
    o.fillStyle = ink(0.95); o.beginPath(); o.arc(p[0], p[1], 2.2, 0, 7); o.fill(); o.textAlign = right ? "left" : "right";
    o.font = `italic 400 17px ${fonts.serif}`; o.fillText(name, lx + (right ? 6 : -6), ey + 5);
    o.fillStyle = ink(0.45); o.font = mono(9.5); o.fillText(`03.${String(idx + 1).padStart(2, "0")}`, lx + (right ? 6 : -6), ey - 12);
    o.textAlign = "left"; o.globalAlpha = 1;
  });
  // ---- caption and readouts
  o.fillStyle = ink(0.92); o.font = `italic 400 ${clamp(w * 0.03, 20, 28)}px ${fonts.serif}`; o.fillText("Fig. 03, Octopus artifex", 30, h - 46);
  o.fillStyle = ink(0.5); o.font = mono(10.5); o.fillText(w >= 480 ? "MOURAD LABS · SPECIMEN 03 · DEPTH 340 M" : "MOURAD LABS · SPECIMEN 03", 30, h - 26);
  const chroma = Math.round((oc.mottle.x * 0.5 + oc.cloud.x * 0.3 + oc.dark.x * 0.2) * 100), out = oc.arms.filter((a) => a.mode !== "rest").length, n = oc.collection;
  const rows: [string, number, number][] = [[oc.state, 0.88, 500], [`CHROMA ${chroma}% · ${out} ARM${out === 1 ? "" : "S"} OUT`, 0.55, 400], [`GARDEN ${n} SHELL${n === 1 ? "" : "S"}`, 0.55, 400]];
  o.textAlign = "right";
  if (w >= 640) rows.forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, h - 62 + i * 18); });
  else rows.slice(0, 2).forEach(([s, a, wt], i) => { o.fillStyle = ink(a); o.font = mono(i ? 10.5 : 11, wt); o.fillText(s, w - 30, 42 + i * 18); });
  o.textAlign = "left";
}
