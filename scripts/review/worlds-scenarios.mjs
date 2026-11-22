// The creature worlds' capture scenarios (prompt 04, step 0 and gate 2). Shared by the reference
// set (the world prototypes) and the parity set (the app), so both see the same pointer.
//
// Every position is in the creature's slot frame: CSS px from the top-left of the 240 px band
// the creature is framed in (the prototype's .slot; in the app, the card's creature band).
// `probe` is read every frame and gives, in that frame: S (the creature's scale), body, and per
// creature extras (flower, crab, worm, motor). A path returns [x, y] or null (pointer off the card).
import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { encode, step } from "./stepper.mjs";

const lerp = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t));
const circle = (c, r, i, period) => [c[0] + r * Math.cos((i / period) * 2 * Math.PI), c[1] + r * Math.sin((i / period) * 2 * Math.PI)];
/** A fast stroke across a point: `n` frames from one side to the other along x. */
const stroke = (c, half, i, n) => [lerp(c[0] - half, c[0] + half, i / n), c[1] + 2];

/** Scenario lists per creature. `warm` is the ?warm= the page starts from. */
export const SCENARIOS = {
  butterfly: [
    { name: "bask", warm: 6, frames: 360, stills: [90, 200, 340], path: (i, p) => circle([p.body[0] + 0.9 * p.S, p.body[1] - 0.8 * p.S], 40, i, 120) },
    { name: "follow", warm: 2, frames: 360, stills: [90, 200, 340], path: (i, p, s) => [lerp(0.25 * s.w, 0.75 * s.w, 0.5 - 0.5 * Math.cos((i / 240) * 2 * Math.PI)), 0.45 * s.h] },
    { name: "land", warm: 6, frames: 420, stills: [60, 240, 410], hold: true, path: (i, p) => [p.body[0] + 0.7 * p.S, p.body[1] - 0.5 * p.S] },
    { name: "flower", warm: 6, frames: 360, stills: [40, 160, 340], hold: true, path: (i, p) => p.flower },
    { name: "flee", warm: 6, frames: 300, stills: [64, 120, 280], path: (i, p) => (i < 60 ? [p.body[0] + 1.2 * p.S, p.body[1] - 0.6 * p.S] : i < 66 ? stroke(p.body, 0.6 * p.S + 60, i - 60, 6) : [p.body[0] + 1.6 * p.S, p.body[1] - 0.8 * p.S]) },
  ],
  spider: [
    { name: "chase", warm: 4, frames: 420, stills: [100, 250, 400], path: (i, p, s) => (i < 330 ? [lerp(0.2 * s.w, 0.8 * s.w, 0.5 - 0.5 * Math.cos((i / 180) * 2 * Math.PI)), p.body[1] + 0.15 * p.S] : [0.8 * s.w, p.body[1] + 0.15 * p.S]) },
    { name: "scan", warm: 4, frames: 420, stills: [120, 260, 400], hold: true, path: (i, p) => p.motor },
    { name: "dance", warm: 4, frames: 360, stills: [100, 220, 340], path: (i, p) => (i < 200 ? circle(p.body, 0.5 * p.S, i, 48) : [p.body[0] + 0.5 * p.S, p.body[1]]) },
    { name: "estop", warm: 4, frames: 420, stills: [70, 160, 400], path: (i, p, s) => (i < 60 ? [p.body[0] + 0.6 * p.S, p.body[1] - 0.4 * p.S] : i < 66 ? stroke(p.body, 0.45 * s.w, i - 60, 6) : [p.body[0] + 0.9 * p.S, p.body[1] - 0.6 * p.S]) },
  ],
  octopus: [
    { name: "reveal", warm: 8, frames: 300, stills: [60, 150, 290], path: (i, p, s) => [lerp(0.1 * s.w, 0.9 * s.w, 0.5 - 0.5 * Math.cos((i / 150) * 2 * Math.PI)), 0.55 * s.h] },
    { name: "touch", warm: 8, frames: 600, stills: [120, 360, 590], hold: true, path: (i, p) => [p.body[0] + 0.35 * p.S, p.body[1] - 0.25 * p.S] },
    { name: "worms", warm: 8, frames: 240, stills: [30, 120, 230], hold: true, path: (i, p) => p.worm },
    { name: "crab", warm: 8, frames: 240, stills: [30, 120, 230], path: (i, p) => p.crab },
    { name: "ink", warm: 8, frames: 420, stills: [64, 120, 400], path: (i, p, s) => (i < 60 ? [p.body[0] + 0.6 * p.S, p.body[1] - 0.3 * p.S] : i < 66 ? stroke(p.body, 0.45 * s.w, i - 60, 6) : [0.85 * s.w, 0.3 * s.h]) },
  ],
};

/**
 * Runs one scenario on a loaded page. `getProbe()` returns the probe (slot frame); `box` is the
 * slot's page box and `card` the card's. Writes <name>-<scenario>.webm and -1/-2/-3.png.
 * With `hold`, the path is read once (after the first frame) and held, so the pointer is still.
 */
export async function runScenario(page, { getProbe, box, card, out, name, scenario, keepFrames = false }) {
  const dir = `${out}/${name}-${scenario.name}.frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const clip = { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  const size = { w: box.width, h: box.height };
  // Enter from above the card, as a visitor would.
  await page.mouse.move(card.x + card.width / 2, card.y - 40);
  await step(page, 2);
  let held = null;
  for (let i = 0; i < scenario.frames; i++) {
    const probe = await getProbe();
    let at = held ?? (probe ? scenario.path(i, probe, size) : null);
    if (scenario.hold && at && !held && i > 0) held = at;
    if (at) {
      at = [Math.min(box.width - 2, Math.max(2, at[0])), Math.min(box.height - 2, Math.max(-60, at[1]))];
      await page.mouse.move(box.x + at[0], box.y + at[1]);
    }
    await step(page, 1);
    await page.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.png`, clip });
  }
  scenario.stills.forEach((f, k) => copyFileSync(`${dir}/${String(f).padStart(4, "0")}.png`, `${out}/${name}-${scenario.name}-${k + 1}.png`));
  encode(dir, `${out}/${name}-${scenario.name}.webm`, keepFrames);
  await page.mouse.move(card.x + card.width / 2, card.y + card.height + 80);
  return keepFrames ? dir : null;
}

/** Roaming with no pointer: `n` frames, a video and stills every `every` frames. */
export async function runRoam(page, { box, out, name, n = 600, every = 100, keepFrames = false }) {
  const dir = `${out}/${name}-roam.frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const clip = { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.round(box.width), height: Math.round(box.height) };
  const stills = [];
  for (let i = 0; i < n; i++) {
    await step(page, 1);
    const file = `${dir}/${String(i).padStart(4, "0")}.png`;
    await page.screenshot({ path: file, clip });
    if (i % every === every - 1) {
      const still = `${out}/${name}-roam-${String(Math.round((i + 1) / 60)).padStart(2, "0")}s.png`;
      copyFileSync(file, still);
      stills.push(still);
    }
  }
  encode(dir, `${out}/${name}-roam.webm`, keepFrames);
  return { stills, frames: keepFrames ? dir : null };
}
