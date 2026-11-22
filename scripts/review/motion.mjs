// Review gate 3: record the page load and read the real animation timings back from the browser.
// Usage: node scripts/review/motion.mjs [baseUrl] [outDir]
import { chromium } from "@playwright/test";
import { mkdirSync, readdirSync, renameSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/morad-com/screens";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: `${out}/_video`, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
// Catch the entrance animations the moment they exist, before any of them finishes.
await page.addInitScript(() => {
  const read = () => {
    const rows = document.getAnimations().map((a) => {
      const t = a.effect.getComputedTiming();
      const el = a.effect.target;
      return {
        element: (el.className?.toString() ?? el.tagName).replace(/Hero-module__\w+__/g, "").slice(0, 28),
        animation: a.animationName ?? "transition",
        delay: t.delay,
        duration: t.duration,
        // CSS applies the timing function per keyframe, so read it from the computed style.
        easing: getComputedStyle(el).animationTimingFunction,
        fill: t.fill,
      };
    });
    if (rows.length) window.__entrance = rows;
    else requestAnimationFrame(read);
  };
  document.addEventListener("DOMContentLoaded", read);
});
const started = Date.now();
await page.goto(base, { waitUntil: "load" });
const liveAt = await page
  .waitForFunction(() => document.getElementById("hero")?.hasAttribute("data-live"), null, { timeout: 8000 })
  .then(() => Date.now() - started)
  .catch(() => null);
await page.waitForTimeout(1500);
const rows = await page.evaluate(() => window.__entrance ?? []);
console.table(rows.sort((a, b) => a.delay - b.delay));
const end = Math.max(...rows.map((r) => r.delay + r.duration));
console.log(`entrance ends at ${end} ms; live scene took over about ${liveAt} ms after navigation started`);
await context.close();
await browser.close();
const file = readdirSync(`${out}/_video`).find((f) => f.endsWith(".webm"));
if (file) renameSync(`${out}/_video/${file}`, `${out}/load.webm`);
