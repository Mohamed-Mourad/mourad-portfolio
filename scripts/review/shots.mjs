// Review gate 2: screenshots of the hero at every supported width.
// Usage: node scripts/review/shots.mjs [baseUrl] [outDir]
// Needs the production server running (pnpm build && pnpm start).
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });

const SIZES = [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [390, 844],
  [360, 740],
];

const browser = await chromium.launch({ channel: "chrome" });

async function shot(name, width, height, options = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: options.reducedMotion ?? "no-preference",
    javaScriptEnabled: options.js ?? true,
    hasTouch: width < 700 || height < 500,
    isMobile: width < 700 || height < 500,
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  // Let the entrance settle and the live scene take over before capturing.
  await page.waitForTimeout(options.wait ?? 3600);
  if (options.hover) await page.hover(options.hover);
  if (options.hover) await page.waitForTimeout(700);
  const live = await page.evaluate(() => document.getElementById("hero")?.hasAttribute("data-live") ?? false);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: options.fullPage ?? false });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(`${name}: live=${live} horizontalOverflow=${overflow}px`);
  await context.close();
}

for (const [w, h] of SIZES) {
  await shot(`hero-${w}`, w, h);
  await shot(`hero-${w}-full`, w, h, { fullPage: true });
}
await shot("hero-1366x768", 1366, 768);
await shot("hero-1280x720", 1280, 720);
await shot("hero-844x390-landscape", 844, 390);
await shot("hero-1440-reduced-motion", 1440, 900, { reducedMotion: "reduce" });
await shot("hero-1440-no-js", 1440, 900, { js: false, wait: 1800 });
await shot("hero-390-no-js", 390, 844, { js: false, wait: 1800 });
await shot("hero-1440-hover-labs", 1440, 900, { hover: 'a[data-arm="labs"]' });
await shot("hero-1440-hover-robotics", 1440, 900, { hover: 'a[data-arm="robotics"]' });

await browser.close();
