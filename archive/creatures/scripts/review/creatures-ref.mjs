// Step 0 references: each prototype's card mode at the mourad.com card's real size (a 405 px
// wide card, the slot 240 px tall), on virtual 60 Hz time with ?fixed.
// Usage: node scripts/review/creatures-ref.mjs [outDir] [width] [height]
// Writes creatures-ref-<creature>-{rest,hover-1,hover-2,hover-3,reduced,reduced-hover}.png
// and creatures-ref-<creature>-hover.webm.
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";
import { captureCreature, settle } from "./creature-capture.mjs";
import { STEPPER, step } from "./stepper.mjs";

const out = process.argv[2] ?? "docs/design/mourad-com/screens";
const width = Number(process.argv[3] ?? 405);
const height = Number(process.argv[4] ?? 240);
const prefix = process.argv[5] ?? "creatures-ref";
mkdirSync(out, { recursive: true });
const SIZE = `.stage{display:none} .card{width:${width}px} .slot{height:${height}px;min-height:${height}px;flex:none}`;

const browser = await launch();
for (const name of ["butterfly", "spider", "octopus"]) {
  for (const reduced of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
    const page = await context.newPage();
    await page.addInitScript(STEPPER);
    await page.goto(pathToFileURL(`experiments/creatures/${name}/index.html`).href + "?fixed");
    await page.addStyleTag({ content: SIZE });
    await page.evaluate(() => document.fonts.ready);
    await step(page, 2);
    const card = page.locator("#card");
    const slot = page.locator("#slot");
    await card.scrollIntoViewIfNeeded();
    if (!reduced) {
      await captureCreature(page, { card, slot, out, name: `${prefix}-${name}` });
    } else {
      const cardBox = await card.boundingBox();
      const box = await slot.boundingBox();
      const clip = { x: Math.floor(box.x), y: Math.floor(box.y), width: Math.round(box.width), height: Math.round(box.height) };
      await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y - 80);
      await settle(page, 240);
      await page.screenshot({ path: `${out}/${prefix}-${name}-reduced.png`, clip });
      await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.35);
      await settle(page, 240);
      await page.screenshot({ path: `${out}/${prefix}-${name}-reduced-hover.png`, clip });
    }
    console.log(`${name}${reduced ? " (reduced)" : ""} done`);
    await context.close();
  }
}
await browser.close();
