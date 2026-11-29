// Prompt 04, step 0: the world prototypes' card mode at the mourad.com card's real size (a 405 px
// card at 1440, the creature framed in a 240 px slot), on virtual 60 Hz time with ?fixed.
// Usage: node scripts/review/worlds-ref.mjs [outDir] [only]
// Writes, per creature, worlds-ref-<creature>-:
//   rest-{0,20,60}s.png          no pointer, after ?warm= 0, 20 and 60 s
//   roam.webm, roam-NNs.png      10 s of roaming with no pointer
//   <interaction>.webm, -1/2/3.png  each hover interaction (worlds-scenarios.mjs)
//   reduced.png, reduced-hover.png
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";
import { STEPPER, step } from "./stepper.mjs";
import { SCENARIOS, runRoam, runScenario } from "./worlds-scenarios.mjs";

const out = process.argv[2] ?? "docs/design/mourad-com/screens";
const only = process.argv[3];
const prefix = "worlds-ref";
mkdirSync(out, { recursive: true });
const SIZE = ".stage{display:none} .row{display:block} .notes{display:none} .card{width:405px} .slot{height:240px;min-height:240px;flex:none}";

/** The prototype's probe, in the slot's CSS px. */
export const protoProbe = (name) => {
  const s = window.__specimens?.slot;
  if (!s?.lastVP) return null;
  const w = s.el.clientWidth;
  const h = s.el.clientHeight;
  const P = (p) => s.project(s.lastVP, p, w, h);
  const out = { S: s.S, w, h };
  if (name === "octopus") {
    out.body = s.headScreen;
    out.crab = s.crabScreen;
    const c = [0.98, 0.64, 0.08];
    const r = [0.44, 0.32, 0.3];
    const d = [0.1, -0.5, 0.85];
    const l = Math.hypot(...d);
    out.worm = P([c[0] + (d[0] / l) * r[0], c[1] + (d[1] / l) * r[1], c[2] + (d[2] / l) * r[2] + 0.06]);
  } else if (name === "spider") {
    out.body = s.bodyScreen;
    out.motor = P([1.02, -0.12, 0.12]);
  } else {
    out.body = s.bodyScreen;
    const here = s.b.perch?.ref;
    let best = null;
    for (const f of s.world.flowers) {
      if (f === here) continue;
      const q = P(f.surfaceAt(s.world.t));
      if (q[0] < 0.12 * w || q[0] > 0.88 * w || q[1] < 0.2 * h || q[1] > 0.95 * h) continue;
      const d = Math.hypot(q[0] - s.bodyScreen[0], q[1] - s.bodyScreen[1]);
      if (!best || d > best[1]) best = [q, d];
    }
    out.flower = best ? best[0] : [0.7 * w, 0.75 * h];
  }
  if (out.body) out.body = [out.body[0], out.body[1]];
  return out;
};

async function open(browser, name, { warm = 0, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  await page.addInitScript(STEPPER);
  await page.goto(pathToFileURL(`experiments/creatures/worlds/${name}/index.html`).href + `?fixed&warm=${warm}`);
  await page.addStyleTag({ content: SIZE });
  await page.evaluate(() => document.fonts.ready);
  await step(page, 3);
  const card = page.locator("#card");
  await card.scrollIntoViewIfNeeded();
  await step(page, 2);
  return { context, page, card: await card.boundingBox(), box: await page.locator("#slot").boundingBox() };
}

const browser = await launch();
for (const name of ["butterfly", "spider", "octopus"]) {
  if (only && only !== name) continue;
  const tag = `${prefix}-${name}`;
  for (const warm of [0, 20, 60]) {
    const { context, page, box } = await open(browser, name, { warm });
    await page.screenshot({ path: `${out}/${tag}-rest-${warm}s.png`, clip: { x: box.x, y: box.y, width: box.width, height: box.height } });
    await context.close();
  }
  {
    const { context, page, box } = await open(browser, name);
    await runRoam(page, { box, out, name: tag });
    await context.close();
  }
  for (const scenario of SCENARIOS[name]) {
    const { context, page, box, card } = await open(browser, name, { warm: scenario.warm });
    await runScenario(page, { getProbe: () => page.evaluate(protoProbe, name), box, card, out, name: tag, scenario });
    console.log(`${name} ${scenario.name}`);
    await context.close();
  }
  {
    const { context, page, box, card } = await open(browser, name, { reduced: true });
    const clip = { x: box.x, y: box.y, width: box.width, height: box.height };
    await step(page, 60);
    await page.screenshot({ path: `${out}/${tag}-reduced.png`, clip });
    await page.mouse.move(card.x + card.width * 0.7, box.y + box.height * 0.4);
    await step(page, 120);
    await page.screenshot({ path: `${out}/${tag}-reduced-hover.png`, clip });
    await context.close();
  }
  console.log(`${name} done`);
}
await browser.close();
