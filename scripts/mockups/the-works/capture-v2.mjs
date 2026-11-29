// Captures of the works v2 prototype (prompt 08) for docs/design/mourad-com/09-the-works.md.
// Needs the app on 4310 (scripts/review/serve.sh) and the prototype preview on 4320 (preview.mjs).
//   node scripts/mockups/the-works/capture-v2.mjs [--only=videos|stills|perf]
// Videos: rendered frame by frame on this machine's GPU with the prototype's virtual clock stepped
// at exactly 1/60 s, so every frame of the 60 fps file is a real 16.7 ms step (no dropped or
// doubled frames from the recorder). Real-time frame timing is measured separately (perf).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { launch, glRenderer } from "../../review/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const out = join(root, "docs/design/mourad-com/screens");
const URL0 = "http://localhost:4320/?virtual";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
mkdirSync(out, { recursive: true });
const ARMS = ["labs", "studio", "robotics"];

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
  await page.goto(URL0 + query, { waitUntil: "load" });
  await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
  return { ctx, page, errors };
}

/** The hover script, the same for every card, in band fractions (y < 0 is over the card's text). */
const HOVER = [
  [0.0, null],
  [0.4, [0.97, -0.35]],
  [1.2, [0.56, 0.36]],
  [1.7, [0.68, 0.26]],
  [2.2, [0.74, 0.5]],
  [2.5, [0.6, 0.52]],
  [3.1, [0.6, 0.52]],
  [3.8, [0.26, 0.46]],
  [4.5, [0.95, 0.3]],
  [4.9, [0.95, 0.3]],
  [4.95, null],
  [6.4, null],
];
const REDUCED = [
  [0.0, null],
  [0.6, [0.6, 0.45]],
  [1.6, [0.3, 0.5]],
  [2.6, null],
  [3.4, null],
];
function at(script, t) {
  for (let i = 0; i + 1 < script.length; i++) {
    const [ta, a] = script[i], [tb, b] = script[i + 1];
    if (t >= ta && t < tb) {
      if (!a || !b) return a;
      const k = (t - ta) / (tb - ta), e = k * k * (3 - 2 * k);
      return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
    }
  }
  return null;
}

/** Steps the virtual clock and grabs one JPEG per 1/60 s of the clip region. */
async function record(page, clip, seconds, { arm = null, script = null } = {}) {
  const dir = mkdtempSync(join(tmpdir(), "works-frames-"));
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) {
    const t = i / 60;
    const p = script ? at(script, t) : null;
    await page.evaluate(
      ([arm, p]) => {
        const W = window.__works;
        if (arm && p) {
          const r = W.bandRect(arm);
          W.pointer(arm, [p[0] * r.w, p[1] * r.h]);
        } else W.pointer(null);
        W.step(1 / 60);
      },
      [arm, p],
    );
    const buf = await page.screenshot({ type: "jpeg", quality: 94, clip });
    writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.jpg`), buf);
  }
  return dir;
}
function encode(dir, file, crop = null) {
  const vf = [crop ? `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y}` : null, "pad=ceil(iw/2)*2:ceil(ih/2)*2"].filter(Boolean).join(",");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "f%05d.jpg"), "-vf", vf, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium", "-r", "60", join(out, file)]);
  console.log("wrote", file);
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
const even = (v, dpr) => Math.floor((v * dpr) / 2) * 2;
const cropOf = (c, dpr) => ({ x: even(c.x, dpr), y: even(c.y, dpr), w: even(c.w, dpr), h: even(c.h, dpr) });

if (!only || only === "videos") {
  const DPR = 2;
  for (const variant of ["person", "solo"]) {
    const { ctx, page, errors } = await open(1440, 900, DPR, variant === "solo" ? "&robotics=solo" : "");
    const { arms, cards } = await prepare(page);
    const clip = arms;
    const arm = (a) => (variant === "solo" ? (a === "robotics" ? "robotics-solo" : null) : a);
    const crops = (dir, kind) => {
      for (const a of ARMS) if (arm(a)) encode(dir, `the-works-v2-${arm(a)}-${kind}.mp4`, cropOf(cards[a], DPR));
      if (variant === "person") encode(dir, `the-works-v2-all-${kind}.mp4`);
    };
    // Build (6 s: the build ends by 4.9 s, then rest) and idle (3 s of rest).
    await page.evaluate(() => window.__works.replay());
    let dir = await record(page, clip, 6);
    crops(dir, "build");
    rmSync(dir, { recursive: true });
    dir = await record(page, clip, 3);
    crops(dir, "idle");
    rmSync(dir, { recursive: true });
    // Hover: the same cursor script in each card, one card at a time.
    for (const a of ARMS) {
      if (!arm(a)) continue;
      dir = await record(page, clip, HOVER[HOVER.length - 1][0], { arm: a, script: HOVER });
      encode(dir, `the-works-v2-${arm(a)}-hover.mp4`, cropOf(cards[a], DPR));
      if (variant === "person") encode(dir, `the-works-v2-all-hover-${a}.mp4`);
      rmSync(dir, { recursive: true });
    }
    // Reduced motion: the finished state; hover cuts to the pose.
    await page.evaluate(() => window.__works.set({ reduced: true }));
    for (const a of ARMS) {
      if (!arm(a)) continue;
      dir = await record(page, clip, REDUCED[REDUCED.length - 1][0], { arm: a, script: REDUCED });
      encode(dir, `the-works-v2-${arm(a)}-reduced.mp4`, cropOf(cards[a], DPR));
      rmSync(dir, { recursive: true });
    }
    console.log(variant, "errors:", errors);
    await ctx.close();
  }
}

if (!only || only === "stills") {
  for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3]]) {
    for (const variant of ["person", "solo"]) {
      const { ctx, page } = await open(w, h, dpr, variant === "solo" ? "&robotics=solo" : "");
      await page.evaluate(() => {
        window.__works.replay();
        for (let i = 0; i < 6 * 60; i++) window.__works.step(1 / 60);
      });
      const tag = variant === "solo" ? "-robotics-solo" : "";
      if (variant === "solo") await page.locator('a[data-arm="robotics"]').screenshot({ path: join(out, `the-works-v2-rest-${w}${tag}.png`) });
      else {
        await page.locator("#arms").screenshot({ path: join(out, `the-works-v2-rest-${w}.png`) });
        await page.screenshot({ path: join(out, `the-works-v2-rest-${w}-full.png`), fullPage: true });
        // The silhouette test: the figure alone, six poses, at the band's size.
        const shots = [];
        for (const s of [1, 2]) {
          await page.evaluate((s) => {
            window.__works.set({ silhouette: s });
            window.__works.step(1 / 60);
          }, s);
          for (const a of ARMS) shots.push(await page.locator(`a[data-arm="${a}"] [data-works-band]`).screenshot());
        }
        await page.evaluate(() => window.__works.set({ silhouette: 0 }));
        const m = await sharp(shots[0]).metadata();
        const cols = w > 800 ? 3 : 2, gap = 8 * dpr;
        const rows = Math.ceil(shots.length / cols);
        await sharp({ create: { width: cols * m.width + (cols + 1) * gap, height: rows * m.height + (rows + 1) * gap, channels: 3, background: "#0c0c0d" } })
          .composite(shots.map((input, i) => ({ input, left: gap + (i % cols) * (m.width + gap), top: gap + Math.floor(i / cols) * (m.height + gap) })))
          .png()
          .toFile(join(out, `the-works-v2-figure-silhouette-${w}.png`));
      }
      await ctx.close();
    }
  }
  console.log("stills done");
}

if (!only || only === "perf") {
  // Real time, real input: the mouse sweeps each card for 4 s while the page runs its own rAF loop.
  const results = {};
  for (const throttle of [1, 4]) {
    const { ctx, page } = await open(1440, 900, 2, "");
    await page.goto("http://localhost:4320/", { waitUntil: "load" });
    await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    const { cards } = await prepare(page);
    const arms0 = await page.evaluate(() => document.querySelector("#arms").getBoundingClientRect().top);
    await page.evaluate(() => {
      window.__works.replay();
      window.__works.stats.ms.length = 0;
      window.__gaps = [];
      let last = performance.now();
      const f = (ts) => {
        window.__gaps.push(ts - last);
        last = ts;
        if (window.__gaps.length < 100000) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    });
    await page.waitForTimeout(5500); // the three builds
    for (const a of ARMS) {
      const c = cards[a];
      const t0 = Date.now();
      while (Date.now() - t0 < 4000) {
        const k = (Date.now() - t0) / 4000;
        await page.mouse.move(c.x + c.w * (0.2 + 0.7 * (0.5 + 0.5 * Math.sin(k * 9))), arms0 + c.h - 240 + 120 + 80 * Math.sin(k * 5));
        await page.waitForTimeout(8);
      }
      await page.mouse.move(5, 5);
      await page.waitForTimeout(800);
    }
    const r = await page.evaluate(() => {
      const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
      const g = window.__gaps.slice(5), ms = window.__works.stats.ms.slice(5);
      return {
        frames: g.length,
        frameGapMs: { p50: q(g, 0.5), p95: q(g, 0.95), p99: q(g, 0.99), max: Math.max(...g) },
        over20ms: g.filter((x) => x > 20).length,
        worksJsMsPerFrame_allThreeCards: { p50: q(ms, 0.5), p95: q(ms, 0.95), max: Math.max(...ms) },
        refresh: 1000 / q(g, 0.5),
      };
    });
    results[`cpu${throttle}x`] = r;
    await ctx.close();
  }
  // First visible response: the band changes on the very first step after the cursor arrives.
  {
    const { ctx, page } = await open(1440, 900, 1, "");
    await prepare(page);
    const firstFrame = {};
    for (const a of ARMS) {
      firstFrame[a] = await page.evaluate(async (a) => {
        const W = window.__works;
        W.replay();
        for (let i = 0; i < 6 * 60; i++) W.step(1 / 60);
        W.pointer(null);
        W.step(1 / 60);
        const cv = document.querySelector(`a[data-arm="${a}"] [data-works-band] canvas`);
        const before = cv.toDataURL();
        const r = W.bandRect(a);
        W.pointer(a, [r.w * 0.6, r.h * 0.4]);
        W.step(1 / 60);
        const changed = cv.toDataURL() !== before;
        W.pointer(null);
        return changed;
      }, a);
    }
    results.bandChangesOnFirstFrameAfterHover = firstFrame;
    await ctx.close();
  }
  results.gl = renderer;
  results.viewport = "1440x900 @2x, three cards drawing every frame (the prototype does not idle; the build stops its loop at rest)";
  writeFileSync(join(out, "the-works-v2-perf.json"), JSON.stringify(results, null, 2) + "\n");
  console.log(JSON.stringify(results, null, 2));
}
await browser.close();
