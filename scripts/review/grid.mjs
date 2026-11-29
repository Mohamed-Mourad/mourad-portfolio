// Review gates 3 and 6 for the card borders: records each card's hover enter, idle shimmer
// and leave, and measures what the grids cost.
// Usage: node scripts/review/grid.mjs [baseUrl] [outDir]
import { chromium } from "@playwright/test";
import { mkdirSync, readdirSync, renameSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: `${out}/_video`, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
const cdp = await context.newCDPSession(page);
await cdp.send("Performance.enable");
const metrics = async () => {
  const { metrics: list } = await cdp.send("Performance.getMetrics");
  const pick = (name) => list.find((m) => m.name === name)?.value ?? 0;
  return { script: pick("ScriptDuration"), task: pick("TaskDuration"), layout: pick("LayoutDuration") + pick("RecalcStyleDuration") };
};
// Counts every animation frame the page asks for, so "idle" can be checked exactly.
await page.addInitScript(() => {
  window.__rafCount = 0;
  const original = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    window.__rafCount += 1;
    return original(callback);
  };
});

await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(3500);
await page.mouse.wheel(0, 300);
await page.mouse.move(720, 80);
// Let everything come to rest: the scene's two-second frame monitor, the scroll, the pointer.
await page.waitForTimeout(4000);

// Idle: nothing hovered, pointer still.
const idleBefore = await metrics();
const rafBefore = await page.evaluate(() => window.__rafCount);
await page.waitForTimeout(5000);
const idleAfter = await metrics();
const rafAfter = await page.evaluate(() => window.__rafCount);
console.log(
  `idle, 5 s, nothing hovered: ${rafAfter - rafBefore} animation frames requested, script ${((idleAfter.script - idleBefore.script) * 1000).toFixed(1)} ms, all main-thread tasks ${((idleAfter.task - idleBefore.task) * 1000).toFixed(1)} ms`,
);

// Each card: enter, three seconds of shimmer, leave.
for (const arm of ["labs", "studio", "robotics"]) {
  const box = await page.locator(`a[data-arm="${arm}"]`).boundingBox();
  await page.evaluate(() => {
    window.__gridStats = { frames: 0, ms: 0, max: 0 };
  });
  await page.mouse.move(box.x + box.width / 2, box.y - 40);
  await page.mouse.move(box.x + box.width / 2, box.y + 30, { steps: 6 });
  await page.waitForTimeout(3000);
  const stats = await page.evaluate(() => window.__gridStats);
  await page.mouse.move(box.x + box.width / 2, box.y - 60, { steps: 6 });
  await page.waitForTimeout(700);
  console.log(
    `${arm}: ${stats.frames} frames, grid script ${(stats.ms / Math.max(stats.frames, 1)).toFixed(3)} ms per frame on average, ${stats.max.toFixed(2)} ms worst`,
  );
}

// Press pulse on one card.
const studio = await page.locator('a[data-arm="studio"]').boundingBox();
await page.evaluate(() => {
  document.addEventListener("click", (event) => event.preventDefault(), true);
});
await page.mouse.move(studio.x + studio.width / 2, studio.y + 30, { steps: 6 });
await page.waitForTimeout(900);
await page.mouse.down();
await page.waitForTimeout(100);
await page.mouse.up();
await page.waitForTimeout(700);
await page.mouse.move(720, 80, { steps: 6 });
await page.waitForTimeout(600);

// After leaving, everything must stop again. Give the light's 400 ms tint and GSAP's ticker
// (which sleeps two seconds after its last tween) time to wind down first.
await page.waitForTimeout(3000);
const endBefore = await page.evaluate(() => window.__rafCount);
await page.waitForTimeout(3000);
const endAfter = await page.evaluate(() => window.__rafCount);
console.log(`three seconds after leaving, over 3 s: ${endAfter - endBefore} animation frames requested`);
console.log(`errors: ${errors.length}${errors.length ? "\n" + errors.join("\n") : ""}`);

await context.close();
await browser.close();
const file = readdirSync(`${out}/_video`).find((f) => f.endsWith(".webm"));
if (file) renameSync(`${out}/_video/${file}`, `${out}/after-grid-hover.webm`);
