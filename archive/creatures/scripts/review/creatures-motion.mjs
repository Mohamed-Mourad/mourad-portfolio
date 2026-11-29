// Review gate 4: one video per card at 1440, the whole card with its grid border, on virtual
// 60 Hz time with ?fixed: approach, enter (ripple, then the creature), life, a fast stroke,
// leave, and the settle to rest. Also reports how long each creature took to settle and stop.
// Usage: node scripts/review/creatures-motion.mjs [appUrl] [outDir]
import { mkdirSync } from "node:fs";
import { launch } from "./browser.mjs";
import { pathAt } from "./creature-capture.mjs";
import { STEPPER, encode, step } from "./stepper.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });
const browser = await launch();

for (const arm of ["labs", "studio", "robotics"]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(STEPPER);
  await page.goto(`${app}?fixed`, { waitUntil: "load" });
  for (let i = 0; i < 120 && !(await page.evaluate(() => !!document.querySelector("#arms canvas"))); i++) {
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  const link = page.locator(`a[data-arm="${arm}"]`);
  const slot = link.locator("[data-creature-slot]");
  await link.scrollIntoViewIfNeeded();
  const card = await link.boundingBox();
  const slotBox = await slot.boundingBox();
  const clip = { x: Math.floor(card.x - 20), y: Math.floor(card.y - 20), width: Math.round(card.width + 40), height: Math.round(card.height + 40) };
  await page.mouse.move(card.x + card.width / 2, card.y - 100);
  for (let i = 0; i < 300 && !(await slot.getAttribute("data-live").then((v) => v !== null)); i++) {
    await step(page, 2);
    await page.waitForTimeout(20);
  }
  const dir = `${out}/after-creatures-motion-${arm}.frames`;
  mkdirSync(dir, { recursive: true });
  let settledAt = null;
  const total = 300 + 900;
  for (let i = 0; i < total; i++) {
    const [x, y] = pathAt(Math.min(i, 300), card, slotBox);
    await page.mouse.move(x, y);
    await step(page, 1);
    if (i % 1 === 0 && i < 300 + 600) await page.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.png`, clip });
    if (i > 300 && settledAt === null) {
      const running = await page.evaluate((k) => window.__creatures?.[k]?.stats()?.running, `${arm}:card`);
      if (running === false) settledAt = i - 300;
    }
    if (settledAt !== null && i >= 300 + 600) break;
  }
  encode(dir, `${out}/after-creatures-motion-${arm}.webm`);
  console.log(`${arm}: after leave, asleep in ${settledAt === null ? "> 15 s" : `${(settledAt / 60).toFixed(2)} s`}`);
  await context.close();
}
await browser.close();
