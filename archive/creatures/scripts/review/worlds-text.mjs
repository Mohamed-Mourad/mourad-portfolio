// Gate 4 (06-creature-worlds.md, section 3): the creatures and the text.
//
// Usage: node scripts/review/worlds-text.mjs [appUrl] [outDir]   (the app's production server)
// On virtual 60 Hz time (?fixed), at 1440 x 900 with all three cards in view:
//   1. three minutes of roaming, then each creature's scripted hover play (worlds-scenarios.mjs)
//      plus its text wink, logging per creature (the engine's text governor): the share of
//      frames with any text covered, the longest continuous cover, the largest share of the
//      name covered, any subdomain-row cover, the largest letter displacement, visits;
//   2. screenshots of each creature's text interaction (worlds-text-<creature>-*.png);
//   3. contrast of the name, line and subdomain row over the world at its brightest under them
//      (text hidden, frames where the creature covers no text, plus parallax corners).
// Writes worlds-text.json and prints a table; exits 1 if any limit is broken.
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { launch } from "./browser.mjs";
import { STEPPER, step } from "./stepper.mjs";
import { SCENARIOS } from "./worlds-scenarios.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
mkdirSync(out, { recursive: true });
const ROAM_S = Number(process.env.ROAM_S ?? 180);
const ARMS = { octopus: "labs", butterfly: "studio", spider: "robotics" };
const LIMITS = { nameCover: 0.15, overText: 2.0, rest: 4.0, shift: 3, turn: 4 };
// Text luminances (tokens): --ink #ecebe6, --ink-soft #b9b8b2.
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const Y = (hex) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const TEXT = { name: { y: Y("#ecebe6"), need: 3 }, line: { y: Y("#b9b8b2"), need: 4.5 }, host: { y: Y("#ecebe6"), need: 4.5 } };

const browser = await launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
await page.addInitScript(STEPPER);
await page.goto(`${app}?fixed`, { waitUntil: "load" });

/** Steps virtual time while real time passes, so chunk downloads and idle callbacks land. */
async function pump(until, max = 600) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(until).catch(() => false)) return true;
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  return false;
}
await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
const ok = await pump(() => ["labs", "studio", "robotics"].every((a) => (window.__creatures?.[`${a}:card`]?.stats()?.frames ?? 0) > 2));
if (!ok) throw new Error("the creatures did not mount");
for (const arm of Object.values(ARMS)) await page.evaluate((k) => window.__creatures[k].resetTextLog(), `${arm}:card`);

const cardBox = (arm) => page.locator(`a[data-arm="${arm}"]`).boundingBox();
const bandBox = (arm) => page.locator(`a[data-arm="${arm}"] [data-creature-slot]`).boundingBox();
const shot = async (arm, file) => page.screenshot({ path: `${out}/${file}`, clip: await cardBox(arm) });

// ---- 1. Roaming, with a burst of screenshots whenever a creature starts a text visit.
await page.mouse.move(720, 40);
const seen = { labs: 0, studio: 0, robotics: 0 };
const shots = { labs: 0, studio: 0, robotics: 0 };
for (let f = 0; f < ROAM_S * 60; f += 30) {
  await step(page, 30);
  for (const [name, arm] of Object.entries(ARMS)) {
    const log = await page.evaluate((k) => window.__creatures[k].textLog(), `${arm}:card`);
    if (log.visits > seen[arm] && shots[arm] < 2) {
      seen[arm] = log.visits;
      shots[arm] += 1;
      for (let k = 0; k < 6; k++) {
        await shot(arm, `worlds-text-${name}-visit${shots[arm]}-${k + 1}.png`);
        await step(page, 30);
        f += 30;
      }
    }
  }
}

// ---- 2. Hover play per creature, then its text wink.
for (const [name, arm] of Object.entries(ARMS)) {
  const card = await cardBox(arm);
  const band = await bandBox(arm);
  for (const scenario of SCENARIOS[name]) {
    await page.mouse.move(card.x + card.width / 2, card.y - 40);
    await step(page, 2);
    let held = null;
    for (let i = 0; i < scenario.frames; i++) {
      const probe = await page.evaluate((k) => window.__creatures[k].probe(), `${arm}:card`);
      const at = held ?? (probe ? scenario.path(i, probe, { w: band.width, h: band.height }) : null);
      if (scenario.hold && at && !held && i > 0) held = at;
      if (at) await page.mouse.move(band.x + Math.min(band.width - 2, Math.max(2, at[0])), band.y + Math.max(-card.height + band.height + 2, Math.min(band.height - 2, at[1])));
      await step(page, 1);
    }
    await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
    await step(page, 60);
  }
  // The wink with the pointer: held on the name's second letter (spider: scan), swept across it (octopus, butterfly: light).
  const letters = await page.evaluate((a) => [...document.querySelectorAll(`a[data-arm="${a}"] [data-letter]`)].map((el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), arm);
  await step(page, 60 * 20); // the cooldown
  if (name === "spider") {
    await page.mouse.move(card.x + card.width / 2, card.y - 40);
    await step(page, 10);
    await page.mouse.move(letters[1][0], letters[1][1]);
    for (let k = 0; k < 8; k++) {
      await step(page, 15);
      if (k >= 3) await shot(arm, `worlds-text-${name}-scan-${k - 2}.png`);
    }
  } else {
    await page.mouse.move(card.x + card.width / 2, card.y - 40);
    await step(page, 10);
    for (let i = 0; i <= 90; i++) {
      const t = i / 90;
      await page.mouse.move(letters[0][0] - 30 + (letters.at(-1)[0] - letters[0][0] + 60) * t, letters[0][1] + 6 * Math.sin(t * 6));
      await step(page, 1);
      if (i % 30 === 15) await shot(arm, `worlds-text-${name}-${name === "octopus" ? "lantern" : "sun"}-${(i - 15) / 30 + 1}.png`);
    }
  }
  await page.mouse.move(card.x + card.width / 2, card.y + card.height + 60);
  await step(page, 60);
}

const logs = {};
for (const [name, arm] of Object.entries(ARMS)) logs[name] = await page.evaluate((k) => window.__creatures[k].textLog(), `${arm}:card`);

// ---- 3. Contrast over the world at its brightest under the text.
await page.addStyleTag({ content: "a[data-arm] [data-text], a[data-arm] [data-text] * { color: transparent !important; text-shadow: none !important; } a[data-arm] [class*=cardDot] { background: transparent !important; }" });
const contrast = {};
for (const [name, arm] of Object.entries(ARMS)) {
  const key = `${arm}:card`;
  const boxes = await page.evaluate((a) => {
    const card = document.querySelector(`a[data-arm="${a}"]`);
    const r0 = card.getBoundingClientRect();
    // What the text actually draws (as the engine's governor measures it), not its block's box.
    const rel = (el) => {
      const rs = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rs.push(r);
      }
      const x0 = Math.min(...rs.map((r) => r.left));
      const y0 = Math.min(...rs.map((r) => r.top));
      const x1 = Math.max(...rs.map((r) => r.right));
      const y1 = Math.max(...rs.map((r) => r.bottom));
      return [x0 - r0.x - 4, y0 - r0.y - 4, x1 - x0 + 8, y1 - y0 + 8];
    };
    return { name: rel(card.querySelector("[data-text=name]")), line: rel(card.querySelector("[data-text=line]")), host: rel(card.querySelector("[data-text=host]")) };
  }, arm);
  const worst = { name: 0, line: 0, host: 0 };
  const measure = async () => {
    const covered = await page.evaluate((k) => window.__creatures[k].textLog().coveredNow, key);
    if (covered) return;
    const png = await page.screenshot({ clip: await cardBox(arm) });
    const { data, info } = await sharp(png).blur(1.2).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [k, [bx, by, bw, bh]] of Object.entries(boxes)) {
      for (let y = Math.max(0, Math.floor(by)); y < Math.min(info.height, by + bh); y++)
        for (let x = Math.max(0, Math.floor(bx)); x < Math.min(info.width, bx + bw); x++) {
          const i = (y * info.width + x) * 3;
          const v = 0.2126 * lin(data[i] / 255) + 0.7152 * lin(data[i + 1] / 255) + 0.0722 * lin(data[i + 2] / 255);
          if (v > worst[k]) worst[k] = v;
        }
    }
  };
  for (let k = 0; k < 16; k++) {
    await step(page, 150);
    await measure();
  }
  for (const [az, el] of [[-6, -3], [-6, 3], [6, -3], [6, 3]]) {
    await page.evaluate(([kk, f]) => window.__creatures[kk].force(f), [key, { az, el }]);
    await step(page, 120);
    await measure();
  }
  await page.evaluate((kk) => window.__creatures[kk].force(null), key);
  contrast[name] = Object.fromEntries(Object.entries(worst).map(([k, y]) => [k, { worldY: +y.toFixed(4), ratio: +((TEXT[k].y + 0.05) / (y + 0.05)).toFixed(2), need: TEXT[k].need }]));
}
await browser.close();

// ---- Report.
let bad = 0;
const rows = [];
for (const [name, log] of Object.entries(logs)) {
  const share = log.frames ? log.coveredFrames / log.frames : 0;
  const breaks = [];
  if (log.maxNameCover > LIMITS.nameCover) breaks.push("name cover");
  if (log.hostFrames > 0) breaks.push("subdomain row covered");
  if (log.longestCover > LIMITS.rest + 0.05) breaks.push("cover time");
  if (log.maxShift > LIMITS.shift + 0.01 || log.maxTurn > LIMITS.turn + 0.01) breaks.push("letter displacement");
  for (const [k, c] of Object.entries(contrast[name])) if (c.ratio < c.need) breaks.push(`contrast ${k} ${c.ratio}:1`);
  bad += breaks.length;
  rows.push({ name, frames: log.frames, coveredShare: +(share * 100).toFixed(2), longestCover: +log.longestCover.toFixed(2), maxNameCover: +(log.maxNameCover * 100).toFixed(1), hostFrames: log.hostFrames, maxShift: +log.maxShift.toFixed(2), maxTurn: +log.maxTurn.toFixed(2), visits: log.visits, longestVisit: +log.longestVisit.toFixed(2), contrast: contrast[name], breaks });
}
writeFileSync(`${out}/worlds-text.json`, JSON.stringify(rows, null, 2));
for (const r of rows)
  console.log(
    `${r.name}: covered ${r.coveredShare}% of ${r.frames} frames, longest ${r.longestCover} s, name ≤ ${r.maxNameCover}%, host frames ${r.hostFrames}, letters ≤ ${r.maxShift} px / ${r.maxTurn}°, visits ${r.visits} (longest ${r.longestVisit} s); contrast name ${r.contrast.name.ratio}:1, line ${r.contrast.line.ratio}:1, host ${r.contrast.host.ratio}:1${r.breaks.length ? "  BREAKS: " + r.breaks.join(", ") : ""}`,
  );
process.exit(bad ? 1 : 0);
