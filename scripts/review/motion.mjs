// Review gate 3: record the page load and read the real animation timings back from the browser.
// Usage: node scripts/review/motion.mjs [baseUrl] [outDir]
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

// ---- Stop motion stops everything (prompt 10): with the visitor's stored Stop, no page runs an
// animation, sections are in place, and the diagram's light does not travel; and pressing Stop on
// the home page while it plays settles the works and leaves the sections below in place.
{
  const { launch } = await import("./browser.mjs");
  const b2 = await launch();
  let bad = 0;
  const report = (ok, msg) => {
    if (!ok) bad++;
    console.log(`${ok ? "pass" : "FAIL"}  ${msg}`);
  };
  const scrollAll = async (page) => {
    for (let y = 0; y < 6000; y += 600) await page.evaluate((v) => scrollTo(0, v), y), await page.waitForTimeout(150);
    await page.waitForTimeout(500);
  };
  const state = (page) =>
    page.evaluate(() => ({
      running: document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName ?? "transition"),
      dimmed: [...document.querySelectorAll("[data-reveal-item]")].filter((e) => getComputedStyle(e).opacity !== "1").length,
    }));
  for (const path of ["/", "/about", "/contact", "/privacy"]) {
    const context = await b2.newContext({ viewport: { width: 1440, height: 900 } });
    await context.addInitScript(() => localStorage.setItem("mourad:motion", "stopped"));
    const page = await context.newPage();
    await page.goto(base + path, { waitUntil: "load" });
    await page.waitForTimeout(3000);
    await scrollAll(page);
    const s = await state(page);
    report(s.running.length === 0 && s.dimmed === 0, `stored Stop ${path}: running ${s.running.join(",") || "none"}, dimmed ${s.dimmed}`);
    await context.close();
  }
  {
    const context = await b2.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    await page.goto(base, { waitUntil: "load" });
    await page.waitForTimeout(3000);
    await page.click("button[data-motion]");
    await page.waitForTimeout(1200);
    await scrollAll(page);
    const s = await state(page);
    report(s.running.length === 0 && s.dimmed === 0, `Stop pressed on / then scrolled: running ${s.running.join(",") || "none"}, dimmed ${s.dimmed}`);
    await context.close();
  }
  await b2.close();
  if (bad) process.exitCode = 1;
}
