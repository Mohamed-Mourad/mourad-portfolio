/*
  The parts of the scene for one frame, ported from the prototype's Specimen.scene(): the bench
  and its machines, the parts bin and hand-off pad, the cables, the LEDs, the desk arm on its
  pedestal, and the spider (sizes in body units, times SS). Card mode (06, section 1) extends the
  bench top to EXT.bench either side and adds the floor under the bench and a faint wall (the
  pegboard's dots stay 2D), so no side of a card is ever bare.
*/
import { M4, v3, type Vec3 } from "../engine/math";
import type { Lab } from "./lab";
import type { Leg } from "./spider";
import { beam, drum, rod, type Item } from "./renderer";
import { ARMB, BENCH, BENCH_FRONT, BIN, BOARD, BUTTON, DOCK, EXT, FLOOR_FADE, LAMP, MOTOR, PAD, SS, UP, WY, frame, rot } from "./world";

const bez = (a: Vec3, b: Vec3, c: Vec3, n: number): Vec3[] => Array.from({ length: n }, (_, i) => { const t = i / (n - 1); return [0, 1, 2].map((k) => (1 - t) * (1 - t) * a[k]! + 2 * (1 - t) * t * b[k]! + t * t * c[k]!) as Vec3; });
const CABLES = [bez([-1.15, 0.33, 0.012], [-0.95, -0.12, 0.01], [-0.72, -0.22, 0.012], 11), bez([0.98, -0.06, 0.012], [0.4, -0.5, 0.01], [-0.08, -0.26, 0.012], 12), bez([-1.15, 0.36, 0.012], [-1.1, 0.55, 0.01], [-1.3, 0.6, 0.012], 5)];

/** What the 2D layer needs from the parts: the scanner's lenses, the legs, the palps, label anchors. */
export type Anchors = { lenses: Vec3[]; legJ: Array<[Leg, Vec3, Vec3, Vec3, Vec3]>; turret: Vec3; carapace: Vec3; battery: Vec3; palp: Vec3; arm: Vec3 };

export function buildScene(lab: Lab, card: boolean): { items: Item[]; anchors: Anchors } {
  const sp = lab.spider, arm = lab.arm, A = sp.axes(), c = sp.center(), I: Item[] = [];
  const yel = { pattern: 0, tone: 0.66, sat: 0.92, ramp: 0.55 }, graph = { pattern: 0, tone: 0.34, sat: 0.08, ramp: 0.4 }, metal = { pattern: 1, tone: 0.7 }, rub = { pattern: 7, tone: 0.2 };
  // ---- the bench and its machines (the card's bench runs on past the card's sides, into the lamp's falloff)
  const bx = card ? EXT.bench : BENCH.x;
  I.push({ mesh: "cube", model: M4.T(0, (BENCH.yF + BENCH.yB) / 2, -0.04), scale: [bx, (BENCH.yB - BENCH.yF) / 2, 0.04], pattern: 5, tone: 0.34, front: card ? BENCH_FRONT : 1, cast: false });
  if (card) {
    // the floor under the bench, seen below its front edge; and the wall the pegboard hangs on, faint, so the engraving never stops
    I.push({ mesh: "cube", model: M4.T(0, (EXT.floorY0 + WY) / 2, EXT.floorZ - 0.01), scale: [EXT.floorX, (WY - EXT.floorY0) / 2, 0.01], pattern: 7, tone: 0.16, alpha: 0.5, fade: FLOOR_FADE, cast: false });
    I.push({ mesh: "cube", model: M4.T(0, WY + 0.01, (EXT.floorZ + EXT.wallZ) / 2), scale: [EXT.wallX, 0.01, (EXT.wallZ - EXT.floorZ) / 2], pattern: 7, tone: 0.06, alpha: 0.36, fade: [LAMP.wallX0, LAMP.wallX1], cast: false });
  }
  I.push({ mesh: "cube", model: M4.T(BOARD.c[0], BOARD.c[1], BOARD.h / 2), scale: [BOARD.hw, BOARD.hd, BOARD.h / 2], pattern: 6, tone: 0.62 });
  I.push(drum([DOCK.c[0], DOCK.c[1], 0.009], UP, DOCK.r, 0.009, { pattern: 9, tone: 0.3, glow: lab.dockGlow.x }));
  I.push({ mesh: "cube", model: M4.T(DOCK.c[0] - 0.16, DOCK.c[1] + 0.1, 0.06), scale: [0.035, 0.03, 0.06], ...graph });
  I.push({ mesh: "sphere", model: M4.T(DOCK.c[0] - 0.16, DOCK.c[1] + 0.07, 0.1), scale: [0.012, 0.012, 0.012], pattern: 4, tone: 0.4, glow: 0.3 + 0.7 * lab.dockGlow.x });
  const M0: Vec3 = [MOTOR.c[0], MOTOR.c[1], 0];
  I.push({ mesh: "cube", model: M4.T(M0[0], M0[1], 0.015), scale: [0.085, 0.085, 0.015], ...graph });
  I.push(drum([M0[0], M0[1], 0.03 + MOTOR.h / 2], UP, MOTOR.r, MOTOR.h / 2, { ...metal, tone: 0.6 }));
  I.push(rod([M0[0], M0[1], 0.15], [M0[0], M0[1], 0.2], 0.007, metal)); I.push({ mesh: "sphere", model: M4.T(M0[0], M0[1], 0.2), scale: [0.018, 0.012, 0.018], ...metal });
  for (let i = 0; i < 3; i++) { const a = lab.prop + i * 2.094, tip = [M0[0] + Math.cos(a) * 0.12, M0[1] + Math.sin(a) * 0.12, 0.2]; I.push(beam([M0[0], M0[1], 0.2], tip, 0.045, 0.006, UP, yel)); }
  I.push({ mesh: "cube", model: M4.T(BUTTON[0], BUTTON[1], 0.016), scale: [0.045, 0.045, 0.016], ...rub });
  I.push(drum([BUTTON[0], BUTTON[1], 0.04 - 0.01 * lab.btn.x], UP, 0.026, 0.01, { pattern: 4, tone: 0.5, sat: 0.6, glow: 0.15 + 0.85 * Math.min(1, lab.propV.x / 10) }));
  // the parts bin and the hand-off pad
  I.push({ mesh: "cube", model: M4.T(BIN.c[0], BIN.c[1], 0.006), scale: [BIN.hw, BIN.hd, 0.006], ...graph });
  for (const [x, y, hx, hy] of [[0, -BIN.hd, BIN.hw, 0.005], [0, BIN.hd, BIN.hw, 0.005], [-BIN.hw, 0, 0.005, BIN.hd], [BIN.hw, 0, 0.005, BIN.hd]] as const) I.push({ mesh: "cube", model: M4.T(BIN.c[0] + x, BIN.c[1] + y, BIN.h / 2), scale: [hx, hy, BIN.h / 2], ...yel, tone: 0.5 });
  I.push({ mesh: "cube", model: M4.T(PAD[0], PAD[1], 0.003), scale: [0.075, 0.075, 0.003], ...rub, tone: 0.26, cast: false });
  for (const [x, y, hx, hy] of [[0, -0.07, 0.075, 0.005], [0, 0.07, 0.075, 0.005], [-0.07, 0, 0.005, 0.075], [0.07, 0, 0.005, 0.075]] as const) I.push({ mesh: "cube", model: M4.T(PAD[0] + x, PAD[1] + y, 0.004), scale: [hx, hy, 0.004], ...yel, cast: false });
  for (const cb of CABLES) for (let i = 0; i < cb.length - 1; i++) I.push(rod(cb[i]!, cb[i + 1]!, 0.011, { ...rub, cast: false }));
  // ---- LEDs (the one the spider carries is its own: exempt from the text limiter)
  for (const l of lab.leds) {
    const p = l.pos, inBoard = l.state === "board", base: Vec3 = inBoard ? [p[0], p[1], p[2] + 0.004] : p, up = UP, flag = l.state === "held";
    const lit = l.lit.x, gl = { pattern: 4, tone: 0.55, sat: 0.55, ramp: 0.7, glow: 0.12 + 0.88 * lit, flag };
    if (!inBoard) for (const s of [-1, 1]) I.push(rod(v3.add(base, [s * 0.006, 0, 0.0]), v3.add(base, [s * 0.006, 0, 0.022]), 0.0022, { ...metal, flag }));
    const b0 = v3.add(base, [0, 0, inBoard ? 0 : 0.02]); I.push(drum(v3.add(b0, [0, 0, 0.004]), up, 0.017, 0.004, gl)); I.push(drum(v3.add(b0, [0, 0, 0.02]), up, 0.014, 0.014, gl));
    I.push({ mesh: "sphere", model: M4.T(b0[0], b0[1], b0[2] + 0.034), scale: [0.014, 0.014, 0.014], ...gl });
  }
  // ---- the arm
  const J = arm.joints(), ay = J.yaw, side: Vec3 = [-Math.sin(ay), Math.cos(ay), 0], fwd: Vec3 = [Math.cos(ay), Math.sin(ay), 0], AB: Vec3 = [ARMB.c[0], ARMB.c[1], 0];
  const PZ = ARMB.ped; I.push(drum([AB[0], AB[1], (PZ - 0.2) / 2], UP, 0.07, (PZ + 0.2) / 2, metal)); I.push(drum([AB[0], AB[1], -0.21], UP, 0.17, 0.015, graph)); I.push({ mesh: "cube", model: M4.T(AB[0], (AB[1] + BENCH.yB) / 2, -0.03), scale: [0.05, (AB[1] - BENCH.yB) / 2 + 0.02, 0.025], ...graph });
  I.push(drum([AB[0], AB[1], PZ + 0.022], UP, 0.14, 0.022, graph)); I.push(drum([AB[0], AB[1], PZ + 0.1], UP, 0.09, 0.06, yel));
  I.push({ mesh: "cube", model: frame([AB[0], AB[1], PZ + 0.17], side, fwd), scale: [0.075, 0.05, 0.035], ...graph });
  I.push(drum(J.S, side, 0.065, 0.075, metal)); I.push(beam(J.S, J.E, 0.075, 0.06, UP, yel)); I.push(drum(J.E, side, 0.052, 0.06, metal));
  I.push(beam(J.E, J.W, 0.058, 0.048, UP, yel)); I.push(drum(J.W, side, 0.036, 0.05, metal));
  const W1 = v3.add(J.W, [0, 0, -0.06]); I.push(rod(J.W, W1, 0.022, graph)); I.push({ mesh: "cube", model: frame(v3.add(W1, [0, 0, -0.012]), side, fwd), scale: [0.05, 0.022, 0.012], ...graph });
  for (const s of [-1, 1]) { const o = v3.add(W1, v3.scale(side, s * (0.012 + 0.03 * arm.grip.x))); I.push(beam(v3.add(o, [0, 0, -0.02]), v3.add(o, [0, 0, -0.075]), 0.012, 0.03, fwd, metal)); }
  I.push({ mesh: "sphere", model: frame(v3.add(W1, [fwd[0] * 0.028, fwd[1] * 0.028, -0.01]), side, [fwd[0], fwd[1], -0.6]), scale: [0.012, 0.012, 0.012], pattern: 3, tone: 0.3, glow: arm.cam.x });
  // ---- the spider (sizes in body units, times SS): its parts carry the creature flag
  const k = SS, hull = { pattern: 2, tone: 0.66, sat: 0.9, ramp: 0.55, flag: true }, sGraph = { ...graph, flag: true }, sMetal = { ...metal, flag: true }, sYel = { ...yel, flag: true }, sRub = { ...rub, flag: true };
  I.push({ mesh: "sphere", model: frame(c, A.r, A.f), scale: [0.088 * k, 0.112 * k, 0.042 * k], ...hull });
  I.push({ mesh: "sphere", model: frame(sp.toW([0, 0, -0.016], A, c), A.r, A.f), scale: [0.078 * k, 0.1 * k, 0.034 * k], ...sGraph });
  const bc = sp.toW([0, -0.155, 0.028], A, c), bf = rot(A.f, A.r, 0.2);
  I.push({ mesh: "sphere", model: frame(bc, A.r, bf), scale: [0.07 * k, 0.1 * k, 0.055 * k], pattern: 8, tone: 0.44, sat: 0.1, glow: sp.battery, flag: true });
  I.push(rod(sp.toW([0, -0.07, 0.008], A, c), sp.toW([0, -0.1, 0.02], A, c), 0.022 * k, sMetal));
  // the sensor turret pans and tilts on its own
  const hf = rot(rot(A.f, A.u, sp.headYaw.x), rot(A.r, A.u, sp.headYaw.x), sp.headPitch.x), hr = rot(A.r, A.u, sp.headYaw.x), hu = v3.cross(hr, hf), hc = sp.toW([0, 0.108, 0.03], A, c);
  I.push(drum(sp.toW([0, 0.1, 0.012], A, c), A.u, 0.022 * k, 0.012 * k, sMetal));
  I.push({ mesh: "sphere", model: frame(hc, hr, hf), scale: [0.048 * k, 0.04 * k, 0.03 * k], ...sGraph, tone: 0.36 });
  const eye = sp.eyes.x, lenses: Vec3[] = [];
  for (const s of [-1, 1]) { const e = v3.add(hc, v3.add(v3.scale(hf, 0.03 * k), v3.scale(hr, s * 0.019 * k))); lenses.push(e); I.push({ mesh: "sphere", model: frame(e, hr, hf), scale: [0.0135 * k, 0.0135 * k, 0.0135 * k], pattern: 3, tone: 0.3, glow: eye, flag: true }); }
  for (const [x, z] of [[-0.03, 0.017], [0.03, 0.017], [-0.011, 0.024], [0.011, 0.024]] as const) { const e = v3.add(hc, v3.add(v3.scale(hf, 0.022 * k), v3.add(v3.scale(hr, x * k), v3.scale(hu, z * k)))); I.push({ mesh: "sphere", model: frame(e, hr, hf), scale: [0.0065 * k, 0.0065 * k, 0.0065 * k], pattern: 3, tone: 0.3, glow: eye * 0.8, flag: true }); }
  // legs: coxa servo, femur with its hydraulic ram, knee actuator, tibia, ankle, tarsus, foot
  const legJ: Anchors["legJ"] = [];
  for (const L of sp.legs) {
    const [H, K, An, F] = sp.legJoints(L, A, c); legJ.push([L, H, K, An, F]);
    I.push(drum(H, A.u, 0.021 * k, 0.019 * k, sMetal)); I.push(beam(H, K, 0.026 * k, 0.03 * k, A.u, sYel));
    const nk = v3.norm(v3.cross(v3.sub(K, H), v3.sub(An, K))), r0 = v3.add(H, v3.scale(A.u, 0.024 * k)), r1 = v3.add(v3.lerp(H, K, 0.6), v3.scale(A.u, 0.022 * k));
    I.push(rod(r0, v3.lerp(r0, r1, 0.55), 0.008 * k, sGraph)); I.push(rod(v3.lerp(r0, r1, 0.45), r1, 0.0045 * k, { ...sMetal, tone: 0.85 }));
    I.push(drum(K, nk, 0.02 * k, 0.017 * k, sMetal)); I.push(beam(K, An, 0.018 * k, 0.021 * k, A.u, sGraph));
    I.push({ mesh: "sphere", model: M4.T(An[0], An[1], An[2]), scale: [0.011 * k, 0.011 * k, 0.011 * k], ...sMetal }); I.push(rod(An, F, 0.0062 * k, sMetal));
    I.push({ mesh: "sphere", model: M4.T(F[0], F[1], F[2] + 0.006 * k), scale: [0.013 * k, 0.008 * k, 0.013 * k], ...sRub });
  }
  // gripper palps
  const palps = sp.palpJoints(A, c);
  for (const [B0, K, E] of palps) {
    I.push(drum(B0, A.r, 0.011 * k, 0.01 * k, sMetal)); I.push(beam(B0, K, 0.012 * k, 0.014 * k, A.u, sYel)); I.push(beam(K, E, 0.009 * k, 0.011 * k, A.u, sGraph));
    I.push({ mesh: "sphere", model: M4.T(E[0], E[1], E[2]), scale: [0.007 * k, 0.007 * k, 0.007 * k], ...sMetal });
  }
  return { items: I, anchors: { lenses, legJ, turret: hc, carapace: sp.toW([0, 0.02, 0.04], A, c), battery: sp.toW([0, -0.16, 0.08], A, c), palp: palps[0]![1], arm: v3.lerp(J.E, J.W, 0.5) } };
}
