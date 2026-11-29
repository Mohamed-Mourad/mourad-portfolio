// Reduced motion: the grid border must be present (static) on hover, on focus, and on touch.
// Usage: node scripts/review/reduced.mjs <baseUrl> <outDir> [prefix]
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
const prefix = process.argv[4] ?? "after";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });

/** Counts lit pixels in a card's grid canvas, and reads its CSS opacity. */
const inspect = (page, arm) =>
  page.evaluate((name) => {
    const canvas = document.querySelector(`a[data-arm="${name}"]`)?.parentElement?.querySelector("canvas");
    if (!canvas) return { canvas: false };
    const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
    let lit = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 4) lit++;
    return { canvas: true, litPixels: lit, cssOpacity: getComputedStyle(canvas).opacity, mode: canvas.dataset.mode };
  }, arm);

{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  const card = page.locator('a[data-arm="studio"]');
  await card.scrollIntoViewIfNeeded();
  console.log("desktop, at rest:", JSON.stringify(await inspect(page, "studio")));
  const box = await card.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + 40, { steps: 4 });
  await page.waitForTimeout(900);
  console.log("desktop, hovered:", JSON.stringify(await inspect(page, "studio")));
  await page.screenshot({ path: `${out}/${prefix}-1440-reduced-motion-hover-studio.png` });
  await page.mouse.move(700, 300);
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.getAttribute("data-arm"))) === "robotics") break;
  }
  await page.waitForTimeout(500);
  console.log("desktop, focused:", JSON.stringify(await inspect(page, "robotics")));
  await page.screenshot({ path: `${out}/${prefix}-1440-reduced-motion-focus-robotics.png` });
  await context.close();
}
{
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  console.log("touch, at rest:", JSON.stringify(await inspect(page, "labs")));
  await page.screenshot({ path: `${out}/${prefix}-390-reduced-motion.png` });
  await context.close();
}
await browser.close();

// ---- Every page (prompt 10): with reduced motion nothing runs, every revealed section is in
// place, and the works load no canvas. Pass/fail; exits non-zero on a failure.
{
  const { launch } = await import("./browser.mjs");
  const b2 = await launch();
  let bad = 0;
  for (const path of ["/", "/about", "/contact", "/privacy"]) {
    const context = await b2.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: "load" });
    await page.waitForTimeout(1500);
    for (let y = 0; y < 6000; y += 600) await page.evaluate((v) => scrollTo(0, v), y), await page.waitForTimeout(120);
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => ({
      running: document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? a.constructor.name),
      dimmed: [...document.querySelectorAll("[data-reveal-item]")].filter((e) => getComputedStyle(e).opacity !== "1").length,
      canvases: document.querySelectorAll("[data-works-band] canvas").length,
    }));
    const ok = r.running.length === 0 && r.dimmed === 0 && r.canvases === 0;
    if (!ok) bad++;
    console.log(`${ok ? "pass" : "FAIL"}  reduced motion ${path}: running ${r.running.length ? r.running.join(",") : "none"}, dimmed sections ${r.dimmed}, works canvases ${r.canvases}`);
    await context.close();
  }
  await b2.close();
  if (bad) process.exitCode = 1;
}
