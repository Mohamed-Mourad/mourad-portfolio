// Records the interactions a still cannot show: card hovers (including the tilted card's
// corners), the scroll exit, keyboard traversal, and a click through the handoff.
// Usage: node scripts/review/interactions.mjs [baseUrl] [outDir]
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
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
// The arm sites do not exist yet. Hold their navigation so the handoff can be watched.
await page.route(/morad\.com/, (route) => route.abort());

await page.goto(base, { waitUntil: "load" });
await page.waitForTimeout(3000);
// The arm sites do not exist yet. Cancel the navigation after the page's own handler has run
// (it listens on the hero; this listens on the document), so the handoff can be watched.
await page.evaluate(() => {
  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a[data-arm]")) event.preventDefault();
  });
});

// Hover each card, then sweep the tilted card's corners, counting hover changes.
const flips = await page.evaluate(() => {
  window.__flips = 0;
  const item = document.querySelectorAll("#arms > li")[2];
  let last = item.matches(":hover");
  const tick = () => {
    const now = item.matches(":hover");
    if (now !== last) window.__flips += 1;
    last = now;
    requestAnimationFrame(tick);
  };
  tick();
  return 0;
});
for (const arm of ["labs", "studio", "robotics"]) {
  const box = await page.locator(`a[data-arm="${arm}"]`).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 60, { steps: 12 });
  await page.waitForTimeout(900);
}
const robotics = await page.locator('a[data-arm="robotics"] [data-shell]').boundingBox();
// Rest the pointer just inside each edge of the tilted card. A flicker shows as repeated hover changes.
await page.mouse.move(700, 500, { steps: 8 });
await page.waitForTimeout(600);
const before = await page.evaluate(() => window.__flips);
const points = [
  [robotics.x + robotics.width - 6, robotics.y + 30],
  [robotics.x + 10, robotics.y + 12],
  [robotics.x + robotics.width - 12, robotics.y + 70],
];
for (const [x, y] of points) {
  await page.mouse.move(x, y, { steps: 6 });
  await page.waitForTimeout(900);
  await page.mouse.move(700, 500, { steps: 6 });
  await page.waitForTimeout(500);
}
const after = await page.evaluate(() => window.__flips);

// Scroll exit and back.
await page.mouse.wheel(0, 400);
await page.waitForTimeout(1200);
await page.mouse.wheel(0, -400);
await page.waitForTimeout(1200);

// Keyboard traversal.
for (let i = 0; i < 10; i++) {
  await page.keyboard.press("Tab");
  await page.waitForTimeout(350);
}
await page.keyboard.press("Escape");
await page.mouse.move(700, 500);
await page.mouse.click(700, 500);
await page.waitForTimeout(400);

// Click through the handoff. Tint must hold through the press.
const studio = await page.locator('a[data-arm="studio"] [data-shell]').boundingBox();
await page.mouse.move(studio.x + studio.width / 2, studio.y + 40, { steps: 10 });
await page.waitForTimeout(700);
await page.mouse.down();
await page.waitForTimeout(120);
await page.mouse.up();
await page.waitForTimeout(900);
const curtain = await page.evaluate(() => {
  const el = document.querySelector("[data-curtain]");
  return { visible: getComputedStyle(el).visibility, clip: getComputedStyle(el).clipPath };
});
await page.waitForTimeout(4200);
const restored = await page.evaluate(() => getComputedStyle(document.querySelector("[data-curtain]")).visibility);

console.log(`hover changes while resting on the tilted card's edges: ${after - before} (6 expected: in and out, three times)`);
console.log(`curtain after click: ${curtain.visible}, ${curtain.clip}; after the 4 s reset: ${restored}`);
console.log(`errors: ${errors.length}${errors.length ? "\n" + errors.slice(0, 5).join("\n") : ""}`);

await context.close();
await browser.close();
const file = readdirSync(`${out}/_video`).find((f) => f.endsWith(".webm"));
if (file) renameSync(`${out}/_video/${file}`, `${out}/interactions.webm`);
