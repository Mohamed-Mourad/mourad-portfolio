// Captures of the works v3 prototype (prompt 09) for docs/design/mourad-com/09-the-works.md.
// Needs the app on 4310 (scripts/review/serve.sh) and the prototype on 4320 (preview.mjs).
//   node scripts/mockups/the-works/capture-v3.mjs [--only=videos|stills|perf]
// Videos are rendered frame by frame on this machine's GPU with the prototype's clock stepped at
// exactly 1/60 s, so every frame of the 60 fps file is a real 16.7 ms step. Real-time timing is
// measured separately (perf).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { launch, glRenderer } from "../../review/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../../docs/design/mourad-com/screens");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const ARMS = ["labs", "studio", "robotics"];
mkdirSync(out, { recursive: true });

const browser = await launch();
const renderer = await (async () => {
  const p = await browser.newPage();
  const r = await glRenderer(p);
  await p.close();
  return r;
})();
console.log("GL:", renderer);

async function open(w, h, dpr, query = "") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://localhost:4320/?virtual${query}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
  return { ctx, page, errors };
}
async function prepare(page) {
  await page.evaluate(() => {
    const a = document.querySelector("#arms");
    scrollTo(0, a.getBoundingClientRect().top + scrollY - 24);
  });
  await page.waitForTimeout(200);
  return page.evaluate(() => {
    const a = document.querySelector("#arms").getBoundingClientRect();
    const cards = {};
    for (const c of document.querySelectorAll("#arms a[data-arm]")) {
      const r = c.getBoundingClientRect();
      cards[c.dataset.arm] = { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
    }
    return { arms: { x: a.left, y: a.top, width: a.width, height: a.height }, cards };
  });
}
/** Steps the clock 1/60 s per frame and grabs each frame. `at(i)` may act before frame i. */
async function record(page, clip, seconds, at = null) {
  const dir = mkdtempSync(join(tmpdir(), "works3-"));
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) {
    if (at) await at(i);
    await page.evaluate(() => window.__works.step(1 / 60, true));
    writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.jpg`), await page.screenshot({ type: "jpeg", quality: 94, clip }));
  }
  return dir;
}
const even = (v, dpr) => Math.floor((v * dpr) / 2) * 2;
function encode(dir, file, c = null, dpr = 2) {
  const vf = [c ? `crop=${even(c.w, dpr)}:${even(c.h, dpr)}:${even(c.x, dpr)}:${even(c.y, dpr)}` : null, "pad=ceil(iw/2)*2:ceil(ih/2)*2"].filter(Boolean).join(",");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "f%05d.jpg"), "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium", "-r", "60", join(out, file)]);
  console.log("wrote", file);
}

if (!only || only === "videos") {
  const { ctx, page, errors } = await open(1440, 900, 2);
  const { arms, cards } = await prepare(page);
  // Two full loops of every card (the longest loop is 13.2 s), each card from the start of its own loop.
  await page.evaluate(() => window.__works.reset({ zero: true }));
  let dir = await record(page, arms, 26.4);
  for (const a of ARMS) encode(dir, `the-works-v3-${a}-loops.mp4`, cards[a]);
  rmSync(dir, { recursive: true });
  // The three together, as a visitor sees them: offset in phase.
  await page.evaluate(() => window.__works.reset());
  dir = await record(page, arms, 26.4);
  encode(dir, "the-works-v3-all.mp4");
  rmSync(dir, { recursive: true });
  // Stop motion: playing for 3 s, then the page's own control is pressed; each scene settles to its key beat.
  await page.evaluate(() => window.__works.reset());
  dir = await record(page, arms, 6, async (i) => {
    if (i === 180) await page.evaluate(() => document.querySelector("[data-motion]")?.click());
  });
  encode(dir, "the-works-v3-stop.mp4");
  rmSync(dir, { recursive: true });
  await page.evaluate(() => document.querySelector("[data-motion]")?.click()); // play again
  // Reduced motion: the key beat, drawn once (2 s of it).
  await page.evaluate(() => window.__works.set({ reduced: true }));
  dir = await record(page, arms, 2);
  encode(dir, "the-works-v3-reduced.mp4");
  rmSync(dir, { recursive: true });
  console.log("errors:", errors);
  await ctx.close();
  // The technique test: the same gesture three ways (2 loops of 4 s).
  {
    const { ctx, page } = await open(1440, 900, 2, "&technique");
    const { arms } = await prepare(page);
    await page.evaluate(() => window.__works.reset());
    const dir = await record(page, arms, 8);
    encode(dir, "the-works-v3-technique.mp4");
    rmSync(dir, { recursive: true });
    await page.evaluate(() => {
      window.__works.reset();
      for (let i = 0; i < 108; i++) window.__works.step(1 / 60, true);
    });
    await page.locator("#arms").screenshot({ path: join(out, "the-works-v3-technique-1440.png") });
    await ctx.close();
  }
}

if (!only || only === "stills") {
  // The key beats (the reduced-motion frame), at 1440 and 390.
  for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3]]) {
    const { ctx, page } = await open(w, h, dpr, "&reduced");
    await prepare(page);
    await page.evaluate(() => window.__works.step(1 / 60, true));
    await page.locator("#arms").screenshot({ path: join(out, `the-works-v3-key-${w}.png`) });
    await page.screenshot({ path: join(out, `the-works-v3-key-${w}-full.png`), fullPage: true });
    await ctx.close();
  }
  console.log("stills done");
}

if (!only || only === "perf") {
  const results = {};
  for (const throttle of [1, 4]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto("http://localhost:4320/", { waitUntil: "load" });
    await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    // Off screen first: at the top of the page the bands are below the fold, so nothing may draw.
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(600);
    const d0 = await page.evaluate(() => window.__works.stats.draws ?? 0);
    await page.waitForTimeout(2000);
    const offscreenDraws = (await page.evaluate(() => window.__works.stats.draws ?? 0)) - d0;
    // In view, three loops for 12 s; the mouse rests on Studio for the middle 4 s (60 fps there, 30 elsewhere).
    await prepare(page);
    await page.evaluate(() => {
      window.__works.stats.ms.length = 0;
      window.__works.stats.draws = 0;
      window.__gaps = [];
      let last = performance.now();
      const f = (ts) => {
        window.__gaps.push(ts - last);
        last = ts;
        requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await page.waitForTimeout(4000);
    const box = await page.locator('a[data-arm="studio"]').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 120);
    await page.waitForTimeout(4000);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(4000);
    const r = await page.evaluate(() => {
      const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
      const g = window.__gaps.slice(5), ms = window.__works.stats.ms.slice(5);
      return {
        frames: g.length,
        frameGapMs: { p50: q(g, 0.5), p95: q(g, 0.95), p99: q(g, 0.99), max: Math.max(...g) },
        over20ms: g.filter((x) => x > 20).length,
        worksJsMsPerFrame_threeLoops: { p50: q(ms, 0.5), p95: q(ms, 0.95), max: Math.max(...ms) },
        cardDrawsIn12s: window.__works.stats.draws,
      };
    });
    r.drawsWhileOffscreen2s = offscreenDraws;
    results[`cpu${throttle}x`] = r;
    await ctx.close();
  }
  results.gl = renderer;
  results.viewport = "1440x900 @2x; three loops in view; cards not hovered at 30 fps, the hovered one at 60";
  writeFileSync(join(out, "the-works-v3-perf.json"), JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(results, null, 2));
}
await browser.close();
