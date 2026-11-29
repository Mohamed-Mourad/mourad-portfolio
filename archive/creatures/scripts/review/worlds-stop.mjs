// Gate 4 of prompt 05: the stop control.
// Usage: node scripts/review/worlds-stop.mjs [appUrl] [outDir]   (the app's production server)
//   1. A video per card (and its grid border) on virtual 60 Hz time with ?fixed: roaming, Stop,
//      the walk or flight to centre, everything still, Play, roaming again:
//      after-stop-<arm>.webm; and the same under reduced motion: after-stop-reduced-<arm>.webm.
//   2. A reload while stopped: the first paint (the still) and the live canvas's first frame
//      after Play are compared pixel for pixel (after-stop-reload-<arm>-{still,live}.png).
//   3. An idle trace while stopped: every requestAnimationFrame and timer the page schedules in
//      3 s of real time, by caller (none may come from the creatures or the hero).
import { mkdirSync, rmSync } from "node:fs";
import sharp from "sharp";
import { launch } from "./browser.mjs";
import { STEPPER, encode, step } from "./stepper.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });
const ARMS = ["labs", "studio", "robotics"];
const browser = await launch();
let bad = 0;

async function pump(page, until, max = 600) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(until).catch(() => false)) return true;
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  return false;
}
const motion = (page) => page.evaluate(() => document.querySelector("[data-motion]")?.getAttribute("data-motion"));
const label = (page) => page.evaluate(() => document.querySelector("[data-motion]")?.textContent);

// ---- 1. Videos.
for (const reduced of [false, true]) {
  for (const arm of ARMS) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
    await context.addInitScript(() => localStorage.setItem("mourad:motion", "playing"));
    const page = await context.newPage();
    await page.addInitScript(STEPPER);
    await page.goto(`${app}?fixed`, { waitUntil: "load" });
    await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
    const key = `${arm}:card`;
    if (reduced) {
      // Reduced motion: a creature mounts when its card is approached.
      const b = await page.locator(`a[data-arm="${arm}"]`).boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y - 100);
    }
    await pump(page, (k) => (window.__creatures?.[k]?.stats()?.frames ?? 0) > 1 || false, 600);
    const card = await page.locator(`a[data-arm="${arm}"]`).boundingBox();
    const button = await page.locator("[data-motion]").boundingBox();
    const clip = { x: Math.floor(Math.min(card.x - 24, button.x - 8)), y: Math.floor(button.y - 8), width: 0, height: 0 };
    clip.width = Math.round(Math.max(card.x + card.width + 24, button.x + button.width + 8) - clip.x);
    clip.height = Math.round(card.y + card.height + 24 - clip.y);
    const dir = `${out}/after-stop-${reduced ? "reduced-" : ""}${arm}.frames`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    let n = 0;
    const frame = async () => {
      await step(page, 1);
      await page.screenshot({ path: `${dir}/${String(n++).padStart(4, "0")}.png`, clip });
    };
    await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
    for (let i = 0; i < 180; i++) await frame();
    await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
    await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
    let stopFrames = 0;
    const labels = new Set();
    for (; stopFrames < 600; stopFrames++) {
      labels.add(await label(page));
      await frame();
      // This card's own creature (the page reads "stopped" only once all three are).
      if ((await page.evaluate((k) => window.__creatures[k].motion(), key)) === "stopped") break;
    }
    const stoppedAfter = (stopFrames + 1) / 60;
    for (let i = 0; i < 90; i++) await frame();
    // While stopped, hover does nothing to the creature.
    await page.mouse.move(card.x + card.width * 0.6, card.y + card.height * 0.7, { steps: 4 });
    for (let i = 0; i < 60; i++) await frame();
    const stillRunning = await page.evaluate((k) => window.__creatures[k].stats().running, key);
    await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
    await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
    await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
    for (let i = 0; i < 180; i++) await frame();
    encode(dir, `${out}/after-stop-${reduced ? "reduced-" : ""}${arm}.webm`);
    const limit = arm === "labs" ? 6 : 4;
    const ok = (reduced ? stoppedAfter <= 0.1 : stoppedAfter <= limit + 0.05) && !stillRunning;
    if (!ok) bad += 1;
    console.log(`${reduced ? "reduced " : ""}${arm}: stopped after ${stoppedAfter.toFixed(2)} s (limit ${reduced ? "one frame" : `${limit} s`}); labels ${[...labels].join(" → ")}; running while stopped and hovered: ${stillRunning}${ok ? "" : "  FAIL"}`);
    await context.close();
  }
}

// ---- 2. Reload while stopped: the still and the first live frame after Play.
for (const arm of ARMS) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => localStorage.setItem("mourad:motion", "stopped"));
  const page = await context.newPage();
  await page.addInitScript(STEPPER);
  await page.goto(`${app}?fixed`, { waitUntil: "load" });
  await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(800);
  await step(page, 120);
  const world = page.locator(`a[data-arm="${arm}"] [data-creature-world]`);
  const box = await world.boundingBox();
  const mounted = await page.evaluate((k) => !!window.__creatures?.[k], `${arm}:card`);
  await page.addStyleTag({ content: "a[data-arm] [data-text], a[data-arm] .letter { visibility: hidden !important; }" });
  const still = await page.screenshot({ clip: box, path: `${out}/after-stop-reload-${arm}-still.png` });
  const button = await page.locator("[data-motion]").boundingBox();
  await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
  await page.mouse.move(10, 10);
  // Step until the live canvas has drawn its first frame (the still steps aside), and no further.
  for (let i = 0; i < 3000; i++) {
    if (await page.evaluate((a) => document.querySelector(`a[data-arm="${a}"] [data-creature-world]`)?.hasAttribute("data-live"), arm)) break;
    await step(page, 1);
    await page.waitForTimeout(5);
  }
  const live = await page.screenshot({ clip: box, path: `${out}/after-stop-reload-${arm}-live.png` });
  // The still is AVIF at quality 45: compare after a 1 px blur, so codec noise on single-pixel
  // lines is not counted but any shift, pose or framing change is.
  const A = await sharp(still).removeAlpha().blur(1).raw().toBuffer();
  const B = await sharp(live).removeAlpha().blur(1).raw().toBuffer();
  let diff = 0;
  let sum = 0;
  for (let i = 0; i < A.length; i++) {
    const d = Math.abs(A[i] - B[i]);
    sum += d;
    if (d > 24) diff += 1;
  }
  const share = (100 * diff) / A.length;
  const mean = sum / A.length;
  console.log(`reload ${arm}: mounted while stopped: ${mounted}; still vs first live frame: mean difference ${mean.toFixed(2)}/255, ${share.toFixed(3)}% of channels differ by more than 24/255`);
  if (mounted || share > 0.5 || mean > 3) bad += 1;
  await context.close();
}

// ---- 3. Idle trace while stopped.
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await context.addInitScript(() => localStorage.setItem("mourad:motion", "playing"));
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__calls = [];
    const wrap = (name) => {
      const orig = window[name].bind(window);
      window[name] = (...args) => {
        if (window.__trace) window.__calls.push(`${name} ${(new Error().stack ?? "").split("\n").slice(2, 4).join(" < ").replace(/\s+/g, " ").slice(0, 200)}`);
        return orig(...args);
      };
    };
    wrap("requestAnimationFrame");
    wrap("setTimeout");
    wrap("setInterval");
  });
  await page.goto(app, { waitUntil: "load" });
  await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
  await page.waitForFunction(() => ["labs", "studio", "robotics"].every((a) => (window.__creatures?.[`${a}:card`]?.stats()?.frames ?? 0) > 10), null, { timeout: 30000 });
  await page.locator("[data-motion]").click();
  await page.mouse.move(10, 10);
  await page.waitForFunction(() => document.querySelector("[data-motion]")?.getAttribute("data-motion") === "stopped", null, { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    window.__calls = [];
    window.__trace = true;
  });
  await page.waitForTimeout(3000);
  const calls = await page.evaluate(() => window.__calls);
  const states = await page.evaluate(() => Object.fromEntries(Object.entries(window.__creatures).map(([k, v]) => [k, v.stats().state])));
  console.log(`idle while stopped: ${calls.length} rAF/timer calls in 3 s; creature states ${JSON.stringify(states)}`);
  for (const c of [...new Set(calls)].slice(0, 12)) console.log(`  ${c}`);
  if (calls.length) bad += 1;
  await context.close();
}

await browser.close();
process.exit(bad ? 1 : 0);
