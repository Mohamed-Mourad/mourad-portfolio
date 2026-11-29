// Gate 6 (prompt 04): a 30 s video of each card at 1440, the whole card with its grid border,
// on virtual 60 Hz time with ?fixed: 10 s of roaming with no pointer, the pointer enters (the
// ripple, then the creature), two of its hover interactions, leaves, and roaming again.
// Usage: node scripts/review/worlds-motion.mjs [appUrl] [outDir]
// Writes after-worlds-motion-<arm>.webm.
import { mkdirSync, rmSync } from "node:fs";
import { launch } from "./browser.mjs";
import { STEPPER, encode, step } from "./stepper.mjs";
import { SCENARIOS } from "./worlds-scenarios.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });
const ARMS = { octopus: "labs", butterfly: "studio", spider: "robotics" };
/** Which two interactions each video shows (the second is the startle). */
const PLAY = { butterfly: ["land", "flee"], spider: ["chase", "estop"], octopus: ["touch", "ink"] };
const browser = await launch();

for (const [name, arm] of Object.entries(ARMS)) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(STEPPER);
  await page.goto(`${app}?fixed`, { waitUntil: "load" });
  await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
  const key = `${arm}:card`;
  for (let i = 0; i < 600; i++) {
    if (await page.evaluate((k) => (window.__creatures?.[k]?.stats()?.frames ?? 0) > 1, key).catch(() => false)) break;
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  const card = await page.locator(`a[data-arm="${arm}"]`).boundingBox();
  const band = await page.locator(`a[data-arm="${arm}"] [data-creature-slot]`).boundingBox();
  // The card and the grid border around it (it lives in the 48 px gap).
  const clip = { x: Math.floor(card.x - 24), y: Math.floor(card.y - 24), width: Math.round(card.width + 48), height: Math.round(card.height + 48) };
  const dir = `${out}/after-worlds-motion-${arm}.frames`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  let n = 0;
  const frame = async () => {
    await step(page, 1);
    await page.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.png`, clip });
  };
  await page.mouse.move(card.x + card.width / 2, card.y - 80);
  for (let i = 0; i < 600; i++) await frame();
  for (const sname of PLAY[name]) {
    const scenario = SCENARIOS[name].find((s) => s.name === sname);
    let held = null;
    const frames = Math.min(scenario.frames, sname === PLAY[name][0] ? 420 : 300);
    for (let i = 0; i < frames; i++) {
      const probe = await page.evaluate((k) => window.__creatures[k].probe(), key);
      const at = held ?? (probe ? scenario.path(i, probe, { w: band.width, h: band.height }) : null);
      if (scenario.hold && at && !held && i > 0) held = at;
      if (at) await page.mouse.move(band.x + Math.min(band.width - 2, Math.max(2, at[0])), band.y + Math.min(band.height - 2, Math.max(-card.height + band.height + 2, at[1])));
      await frame();
    }
  }
  await page.mouse.move(card.x + card.width / 2, card.y + card.height + 80, { steps: 6 });
  while (n < 1800) await frame();
  encode(dir, `${out}/after-worlds-motion-${arm}.webm`);
  console.log(`${arm}: ${n} frames`);
  await context.close();
}
await browser.close();
