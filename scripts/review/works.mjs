// Review gate for the works (09-the-works.md, sections 6–11), against the production server.
// Checks, and writes docs/design/mourad-com/screens/the-works-v7-perf.json:
//   - entrance: each band goes live once in view; stills step aside
//   - frame rate: ~30 fps per unhovered card; main-thread cost per band frame (1x and 4x CPU throttle, 390 px)
//   - off screen: 0 band draws in 2 s; hidden tab: 0 band draws in 2 s
//   - Stop motion: settles within 1 s, then 0 draws; Play resumes
//   - reduced motion: no works chunk, no canvas, stills shown
//   - no JavaScript: stills shown
//   - the works chunk's gzipped size
// Usage: node scripts/review/works.mjs [baseUrl]
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const browser = await launch();
const result = { date: new Date().toISOString(), base, checks: {} };
const fail = [];
const check = (name, ok, detail) => {
  result.checks[name] = { ok, ...detail };
  if (!ok) fail.push(name);
  console.log(`${ok ? "pass" : "FAIL"}  ${name}  ${JSON.stringify(detail)}`);
};

// Counts GL draws on the works canvases, per band, with timestamps.
const COUNT = () => {
  window.__bandDraws = [];
  const orig = WebGL2RenderingContext.prototype.drawArrays;
  WebGL2RenderingContext.prototype.drawArrays = function (...a) {
    const band = this.canvas?.closest?.("[data-works-band]");
    if (band && this.canvas.width) window.__bandDraws.push([band.dataset.worksBand, performance.now()]);
    return orig.apply(this, a);
  };
};
const draws = (page, ms) =>
  page.evaluate(
    (span) =>
      new Promise((r) => {
        const from = window.__bandDraws.length;
        setTimeout(() => r(window.__bandDraws.slice(from)), span);
      }),
    ms,
  );
// two GL draws (pack + lines) make one band frame
const frames = (list) => list.length / 2;
const live = (page) => page.$$eval("[data-works-band]", (es) => es.map((e) => [e.dataset.worksBand, e.hasAttribute("data-works-live"), e.getAttribute("data-works-failed")]));

async function open(opts = {}, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, ...opts });
  await context.addInitScript(COUNT);
  const page = await context.newPage();
  const scripts = [];
  page.on("response", async (r) => {
    if (r.request().resourceType() === "script") scripts.push(r.url());
  });
  await page.goto(base, { waitUntil: "load" });
  return { context, page, scripts };
}

// 1. Live, frame rate, off screen, hidden tab, Stop motion (desktop, 1440 × 700 so the bands start below the fold)
{
  const { context, page, scripts } = await open({}, { width: 1440, height: 700 });
  await page.waitForTimeout(3000);
  const offscreen = frames(await draws(page, 2000));
  check("off screen: no band draws in 2 s", offscreen === 0, { frames: offscreen });
  const stillHidden = await page.$eval('[data-works-band="labs"] img', (i) => getComputedStyle(i.closest("picture")).visibility);
  check("build mode: stills step aside before the entrance", stillHidden === "hidden", { visibility: stillHidden });
  await page.evaluate(() => document.querySelector("#arms").scrollIntoView({ block: "end" }));
  await page.waitForTimeout(2500);
  const l = await live(page);
  check("entrance: every band live after 2.5 s in view", l.every((x) => x[1] && !x[2]), { bands: l });
  const d = await draws(page, 3000);
  const per = Object.fromEntries(["labs", "studio", "robotics"].map((a) => [a, +(frames(d.filter((x) => x[0] === a)) / 3).toFixed(1)]));
  check("frame rate: unhovered cards ~30 fps", Object.values(per).every((f) => f >= 24 && f <= 33), { fps: per });
  await page.mouse.move(700, 650);
  await page.hover('a[data-arm="studio"]');
  const dh = await draws(page, 2000);
  const hov = +(frames(dh.filter((x) => x[0] === "studio")) / 2).toFixed(1);
  check("frame rate: hovered card ~60 fps", hov >= 45, { fps: hov });
  await page.mouse.move(5, 5);
  // hidden tab
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const hidden = frames(await draws(page, 2000));
  check("hidden tab: no band draws in 2 s", hidden === 0, { frames: hidden });
  await page.evaluate(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForTimeout(500);
  // Stop motion
  await page.click("[data-motion]");
  const settling = await draws(page, 1000);
  const after = frames(await draws(page, 2000));
  const label = await page.$eval("[data-motion]", (b) => b.textContent);
  check("Stop motion: settles within 1 s, then nothing", after === 0 && frames(settling) > 0, { settleFrames: frames(settling), framesAfter: after, label });
  await page.click("[data-motion]");
  const resumed = frames(await draws(page, 1000));
  check("Play motion: resumes", resumed > 20, { frames: resumed });
  await page.click("[data-motion]"); // leave it playing for the next contexts? (state is per context)
  // the works chunk
  let chunk = null;
  for (const url of scripts) {
    const body = await page.evaluate(async (u) => (await fetch(u)).text(), url);
    if (body.includes("data-works-live")) chunk = { url: url.replace(/^.*\/_next\//, ""), raw: body.length, gzip: gzipSync(body).length };
  }
  check("works chunk ≤ 40 KB gzipped", !!chunk && chunk.gzip <= 40 * 1024, { chunk });
  await context.close();
}

// 2. Main-thread cost per band frame at 390 px, 1x and 4x CPU throttle (busy time over band frames: an upper bound)
for (const rate of [1, 4]) {
  const { context, page } = await open({ deviceScaleFactor: 2, hasTouch: true, isMobile: true }, { width: 390, height: 844 });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Performance.enable");
  await page.waitForTimeout(3500);
  for (const arm of ["labs", "studio", "robotics"]) {
    await page.evaluate((a) => document.querySelector(`[data-works-band="${a}"]`).scrollIntoView({ block: "center" }), arm);
    await page.waitForTimeout(2500);
    if (rate > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const m0 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    const d = await draws(page, 4000);
    const m1 = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const n = frames(d.filter((x) => x[0] === arm));
    const busy = (m1.TaskDuration - m0.TaskDuration) * 1000;
    const l = await live(page);
    const failed = l.find((x) => x[0] === arm)[2];
    result.checks[`cost ${arm} 390 ${rate}x`] = { frames: n, msPerFrame: +(busy / Math.max(1, n)).toFixed(2), failed };
    console.log(`cost  ${arm} at 390, ${rate}x CPU: ${n} frames in 4 s, ${(busy / Math.max(1, n)).toFixed(2)} ms main thread per frame (all page work)${failed ? `; fell back: ${failed}` : ""}`);
  }
  await context.close();
}

// 3. Reduced motion: no works chunk, no canvas, stills shown
{
  const { context, page, scripts } = await open({ reducedMotion: "reduce" });
  await page.evaluate(() => document.querySelector("#arms").scrollIntoView({ block: "end" }));
  await page.waitForTimeout(3500);
  const canvases = await page.$$eval("[data-works-band] canvas", (c) => c.length);
  const stills = await page.$$eval("[data-works-band] img", (is) => is.map((i) => i.complete && i.naturalWidth > 0 && getComputedStyle(i.closest("picture")).visibility === "visible"));
  let loaded = false;
  for (const url of scripts) if ((await page.evaluate(async (u) => (await fetch(u)).text(), url)).includes("data-works-live")) loaded = true;
  check("reduced motion: stills, no canvas, no works chunk", canvases === 0 && stills.every(Boolean) && !loaded, { canvases, stills, worksChunkLoaded: loaded });
  await context.close();
}

// 4. No JavaScript: stills shown
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  for (const a of ["labs", "studio", "robotics"]) await page.evaluate((x) => document.querySelector(`[data-works-band="${x}"]`).scrollIntoView(), a), await page.waitForTimeout(300);
  const stills = await page.$$eval("[data-works-band] img", (is) => is.map((i) => i.complete && i.naturalWidth > 0 && getComputedStyle(i.closest("picture")).visibility === "visible"));
  check("no JavaScript: stills shown", stills.every(Boolean), { stills });
  await context.close();
}

writeFileSync("docs/design/mourad-com/screens/the-works-v7-perf.json", JSON.stringify(result, null, 2));
await browser.close();
console.log(fail.length ? `\n${fail.length} failed: ${fail.join(", ")}` : "\nall works checks pass");
process.exit(fail.length ? 1 : 0);
