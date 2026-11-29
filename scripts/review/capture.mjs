// Screenshots of the hero with a name prefix, for before/after comparisons.
// Usage: node scripts/review/capture.mjs <baseUrl> <outDir> <prefix>
// Captures: first viewport and full page at 1920, 1440, 1024, 768, 390 and 360; each card's hover
// and keyboard-focus state at 1440; a reduced-motion hover; and a touch (phone) view.
import { launch } from "./browser.mjs";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
const prefix = process.argv[4] ?? "after";
mkdirSync(out, { recursive: true });

const SIZES = [
  [1920, 1080],
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 740],
];
const ARMS = ["labs", "studio", "robotics"];
const browser = await launch();

async function open(width, height, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: options.dpr ?? 1,
    reducedMotion: options.reducedMotion ?? "no-preference",
    hasTouch: width < 700,
    isMobile: width < 700,
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(options.wait ?? 3400);
  return { context, page };
}

async function save(page, name, fullPage = false) {
  await page.screenshot({ path: `${out}/${prefix}-${name}.png`, fullPage });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(`${prefix}-${name}: overflow=${overflow}px`);
}

for (const [w, h] of SIZES) {
  const { context, page } = await open(w, h);
  await save(page, String(w));
  await save(page, `${w}-full`, true);
  await context.close();
}

// The name answering the pointer: bars brighten and thicken near it.
{
  const { context, page } = await open(1440, 900);
  await page.mouse.move(300, 300);
  await page.mouse.move(520, 260, { steps: 20 });
  await page.waitForTimeout(900);
  await save(page, "1440-pointer-on-name");
  await context.close();
}

for (const arm of ARMS) {
  const { context, page } = await open(1440, 900);
  const card = page.locator(`a[data-arm="${arm}"]`);
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y - 60);
  await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 8 });
  await page.waitForTimeout(1600);
  await save(page, `1440-hover-${arm}`);
  await context.close();
}

for (const arm of ARMS) {
  const { context, page } = await open(1440, 900);
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    const at = await page.evaluate(() => document.activeElement?.getAttribute("data-arm"));
    if (at === arm) break;
  }
  await page.waitForTimeout(1200);
  await save(page, `1440-focus-${arm}`);
  await context.close();
}

{
  const { context, page } = await open(1440, 900, { reducedMotion: "reduce" });
  await save(page, "1440-reduced-motion");
  const card = page.locator('a[data-arm="studio"]');
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 4 });
  await page.waitForTimeout(900);
  await save(page, "1440-reduced-motion-hover-studio");
  await context.close();
}
{
  const { context, page } = await open(1440, 900, { reducedMotion: "reduce" });
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.getAttribute("data-arm"))) === "robotics") break;
  }
  await page.waitForTimeout(900);
  await save(page, "1440-reduced-motion-focus-robotics");
  await context.close();
}
{
  const { context, page } = await open(390, 844, { reducedMotion: "reduce" });
  await save(page, "390-reduced-motion");
  await save(page, "390-reduced-motion-full", true);
  await context.close();
}

await browser.close();
