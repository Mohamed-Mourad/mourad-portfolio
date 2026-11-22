// Review gate 7: tab through the page with the keyboard only.
// Usage: node scripts/review/keyboard.mjs [baseUrl] [outDir]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/morad-com/screens";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(3200);

const stops = [];
for (let i = 0; i < 12; i++) {
  await page.keyboard.press("Tab");
  const stop = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      name: el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "",
      tag: el.tagName.toLowerCase(),
      focusVisible: el.matches(":focus-visible"),
      outline: `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
      size: `${Math.round(box.width)}x${Math.round(box.height)}`,
      inViewport: box.top >= 0 && box.bottom <= innerHeight + 1,
    };
  });
  if (!stop) break;
  stops.push(stop);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${out}/keyboard-${String(stops.length).padStart(2, "0")}.png` });
}
console.table(stops);
await browser.close();
