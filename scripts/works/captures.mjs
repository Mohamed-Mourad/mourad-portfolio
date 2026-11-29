// Captures of the works for the review (09-the-works.md, section 15), in docs/design/mourad-com/screens/:
//   the-works-v7-key-{1440,390}.png    the page, every card settled on its key beat (Stop motion)
//   the-works-v7-loop-{arm}.mp4        one loop of each card at 400 px, 60 fps, frame-exact
//   the-works-v7-all-1440.mp4          all three playing together at 1440, 11 s, 60 fps
// The loops are rendered through the harness (the real scenes, the build's renderer); the 1440 clip
// lays those frames into the real page's band rectangles (nothing else on the page moves).
// Usage: sh scripts/review/serve.sh && node scripts/works/captures.mjs [baseUrl]
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const out = "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });
const LOOPS = { labs: 11, studio: 10, robotics: 11 };
const PHASE = { labs: 0, studio: 3.3, robotics: 6.6 };
const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];
const browser = await launch();
const encode = (dir, file) =>
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "f%05d.png"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "16", "-preset", "medium", "-r", "60", join(out, file)]);

// 1. Key beats in the page
const rects = {};
for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 2]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector("#arms").scrollIntoView({ block: "start" }));
  // every band in view once, so each has played its entrance, then stop: each settles on its key beat
  for (const a of Object.keys(LOOPS)) {
    await page.evaluate((x) => document.querySelector(`[data-works-band="${x}"]`).scrollIntoView({ block: "center" }), a);
    await page.waitForTimeout(2200);
  }
  await page.click("[data-motion]");
  await page.waitForTimeout(1500);
  const box = await page.evaluate(() => {
    const r = document.querySelector("#arms").getBoundingClientRect();
    return { x: 0, y: r.top + scrollY - 32, width: innerWidth, height: r.height + 64 };
  });
  if (only !== "all") await page.screenshot({ path: join(out, `the-works-v7-key-${w}.png`), fullPage: true, clip: box });
  if (w === 1440) {
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    Object.assign(rects, await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-works-band]")].map((b) => { const r = b.getBoundingClientRect(); return [b.dataset.worksBand, { x: r.left, y: r.top + scrollY, w: r.width, h: r.height }]; }))));
    await page.screenshot({ path: join(tmpdir(), "works-page-1440.png"), fullPage: true });
  }
  await page.close();
  console.log(`key beats ${w}`);
}

// 2. Loops at 400 px, and the 1440 clip
const h = await startHarness(4338);
const hp = await browser.newPage();
await hp.goto(h.url);
await hp.waitForFunction(() => window.ready);
const frame = async (arm, t, W, dpr) => Buffer.from((await hp.evaluate((o) => window.render(o), { arm, t, W, dpr })).split(",")[1], "base64");
for (const arm of only === "all" ? [] : Object.keys(LOOPS)) {
  const dir = mkdtempSync(join(tmpdir(), `loop-${arm}-`));
  const n = Math.round(LOOPS[arm] * 60);
  for (let i = 0; i < n; i++) writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.png`), await frame(arm, i / 60, 400, 2));
  encode(dir, `the-works-v7-loop-${arm}.mp4`);
  rmSync(dir, { recursive: true });
  console.log(`loop ${arm}: ${n} frames`);
}
{
  const dir = mkdtempSync(join(tmpdir(), "all-"));
  const pageImg = join(tmpdir(), "works-page-1440.png");
  const { height: pageH } = await sharp(pageImg).metadata();
  const top = Math.max(0, Math.min(pageH - 900, Math.round(Math.min(...Object.values(rects).map((r) => r.y)) - 360)));
  const crop = { left: 0, top, width: 1440, height: 900 };
  for (let i = 0; i < 11 * 60; i++) {
    const layers = [];
    for (const arm of Object.keys(LOOPS)) {
      const r = rects[arm];
      layers.push({ input: await frame(arm, PHASE[arm] + i / 60, Math.round(r.w), 1), left: Math.round(r.x), top: Math.round(r.y) });
    }
    await sharp(pageImg).composite(layers).extract(crop).png().toFile(join(dir, `f${String(i).padStart(5, "0")}.png`));
  }
  encode(dir, "the-works-v7-all-1440.mp4");
  rmSync(dir, { recursive: true });
  console.log("all three at 1440");
}
await browser.close();
h.close();
