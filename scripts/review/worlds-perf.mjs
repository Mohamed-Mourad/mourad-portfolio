// Gate 9 (prompt 04): main-thread cost per display frame, real time, production build.
// Wraps requestAnimationFrame before the page loads and sums the time of every callback that
// runs in one display frame (the creatures' steps, draws and GL submits, plus anything else).
// Scenes: all three cards in view with one hovered (each in turn), and the hovered card alone
// in view. Also reports frame intervals (a proxy for GPU time; the WebGL timer query is not
// exposed in Chrome) and that nothing runs off screen or in a hidden tab.
// Usage: node scripts/review/worlds-perf.mjs [appUrl]
import { launch, glRenderer } from "./browser.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const WRAP = () => {
  const raf = window.requestAnimationFrame.bind(window);
  window.__perf = { frames: new Map(), on: false };
  window.requestAnimationFrame = (cb) =>
    raf((t) => {
      const a = performance.now();
      cb(t);
      if (window.__perf.on) window.__perf.frames.set(t, (window.__perf.frames.get(t) ?? 0) + performance.now() - a);
    });
};
const q = (xs, p) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
};
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(WRAP);
await page.goto(app, { waitUntil: "load" });
console.log("GL:", await glRenderer(page));
await page.evaluate(() => document.getElementById("arms").scrollIntoView({ block: "center" }));
await page.waitForFunction(() => ["labs", "studio", "robotics"].every((a) => (window.__creatures?.[`${a}:card`]?.stats()?.frames ?? 0) > 30), null, { timeout: 30000 });
await page.waitForTimeout(2000);

async function sample(ms) {
  await page.evaluate(() => {
    window.__perf.frames.clear();
    window.__perf.on = true;
  });
  await page.waitForTimeout(ms);
  return page.evaluate(() => {
    window.__perf.on = false;
    const ts = [...window.__perf.frames.keys()].sort((a, b) => a - b);
    return { costs: [...window.__perf.frames.values()], gaps: ts.slice(1).map((t, i) => t - ts[i]) };
  });
}
const report = (label, { costs, gaps }) =>
  console.log(`${label}: ${costs.length} frames; main thread per frame p50 ${q(costs, 0.5).toFixed(2)} ms, p95 ${q(costs, 0.95).toFixed(2)} ms, max ${Math.max(...costs).toFixed(2)} ms; frame interval p50 ${q(gaps, 0.5).toFixed(1)} ms, p95 ${q(gaps, 0.95).toFixed(1)} ms`);

await page.mouse.move(720, 60);
report("all three roaming (nothing hovered)", await sample(5000));
for (const arm of ["labs", "studio", "robotics"]) {
  const b = await page.locator(`a[data-arm="${arm}"] [data-creature-slot]`).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y - 60);
  await page.waitForTimeout(300);
  // A slow wander over the band while sampling, so the creature is engaged and answering.
  const run = sample(8000);
  for (let i = 0; i < 80; i++) {
    await page.mouse.move(b.x + b.width * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(i / 6))), b.y + b.height * (0.3 + 0.3 * (0.5 + 0.5 * Math.cos(i / 9))));
    await page.waitForTimeout(100);
  }
  report(`${arm} hovered, the other two roaming`, await run);
  const own = await page.evaluate((k) => window.__creatures[k].stats().ms.slice(-300), `${arm}:card`);
  console.log(`  ${arm} host-measured step+draw: p95 ${q(own, 0.95).toFixed(2)} ms, max ${Math.max(...own).toFixed(2)} ms`);
}
// Off screen: nothing runs.
await page.mouse.move(720, 60);
// A short viewport scrolled to the top puts every card off screen.
await page.setViewportSize({ width: 1440, height: 300 });
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(800);
const off = await sample(2000);
const states = await page.evaluate(() => Object.fromEntries(Object.entries(window.__creatures).map(([k, v]) => [k, v.stats().state])));
console.log(`off screen: ${off.costs.length} rAF frames in 2 s; states ${JSON.stringify(states)}`);
// A hidden tab: the page is told it is hidden (CDP), with the cards in view again.
await page.setViewportSize({ width: 1440, height: 900 });
await page.evaluate(() => document.getElementById("arms").scrollIntoView({ block: "center" }));
await page.waitForTimeout(800);
const cdp = await page.context().newCDPSession(page);
await cdp.send("Emulation.setFocusEmulationEnabled", { enabled: false });
await cdp.send("Page.setWebLifecycleState", { state: "frozen" }).catch(() => undefined);
await page.evaluate(() => {
  Object.defineProperty(document, "hidden", { value: true, configurable: true });
  Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
  document.dispatchEvent(new Event("visibilitychange"));
}).catch(() => undefined);
await cdp.send("Page.setWebLifecycleState", { state: "active" }).catch(() => undefined);
await page.waitForTimeout(300);
const hid = await sample(2000);
const hstates = await page.evaluate(() => Object.fromEntries(Object.entries(window.__creatures).map(([k, v]) => [k, v.stats().state])));
console.log(`hidden tab: ${hid.costs.length} rAF frames in 2 s; states ${JSON.stringify(hstates)}`);
await browser.close();
