// Gate 3 (06-creature-worlds.md, section 1): no side of a card ever shows empty card, a hard
// world edge, or a band where the engraving stops.
//
// Usage: node scripts/review/worlds-edges.mjs [outDir] [only]
// Runs the parity harness, mounts each world in card mode, and for every card size the site
// has (272–1024 px wide, 380–520 px tall, the band its bottom 240 px) drives the camera to every
// extreme: parallax corners (az ±6°, el ±3°) crossed with the creature's follow clamps. Each
// time it samples the composited canvas's outer 4 px on all four sides and fails if
//   - any sample is bare (alpha < 0.98), or
//   - any 32 px run along an edge is flat (luminance range under 3/255: no line crosses it).
// Writes worlds-edges-<creature>.png (every configuration, failures outlined) and prints a
// summary; exits 1 on any failure.
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import sharp from "sharp";
import { launch } from "./browser.mjs";
import { STEPPER, step } from "./stepper.mjs";

const out = process.argv[2] ?? "docs/design/mourad-com/screens";
const only = process.argv[3];
const PORT = Number(process.env.PORT ?? 4331);
mkdirSync(out, { recursive: true });

/** Card sizes: every breakpoint's card (scripts measured at 320–1920), large text, and the still. */
const SIZES = [
  [272, 400],
  [312, 380],
  [342, 380],
  [288, 429],
  [352, 419],
  [405, 419],
  [405, 520],
  [636, 403],
  [704, 403],
  [959, 403],
  [1024, 512],
];
const PARALLAX = [
  [0, 0],
  [-6, -3],
  [-6, 3],
  [6, -3],
  [6, 3],
];
/** Follow clamps per creature (06, section 1), in the creature's world units. */
const FOLLOW = {
  butterfly: [{}, { cx: -1.8, cz: 0.585 }, { cx: 1.8, cz: 0.585 }, { cx: -1.8, cz: 1.375 }, { cx: 1.8, cz: 1.375 }],
  spider: [{}],
  octopus: [{}, { cx: -1.05, cy: -0.1 }, { cx: 1.2, cy: -0.1 }, { cx: -1.05, cy: 0.45 }, { cx: 1.2, cy: 0.45 }],
};
/** The frame follow's pan extremes (prompt 05): the engine's MAX_PAN, ±140 px across, ±48 px up and down. */
const PANS = [{}, { px: -140 }, { px: 140 }, { py: -48 }, { py: 48 }, { px: -140, py: 48 }, { px: 140, py: 48 }];
const ARM = { butterfly: "studio", spider: "robotics", octopus: "labs" };

const server = spawn(`pnpm --filter @mourad/creatures exec vite --config dev/vite.config.ts --port ${PORT}`, { shell: true, stdio: "ignore", env: { ...process.env, NO_HMR: "1" } });
const base = `http://localhost:${PORT}/`;
for (let i = 0; i < 120; i++) {
  if (await fetch(base).then((r) => r.ok).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}

/** Checks one composited RGBA frame. Returns a list of problems. */
function check(data, width, height) {
  const problems = [];
  const D = 4;
  const RUN = 32;
  const lum = (i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  const sides = {
    top: (t, d) => [t, d],
    bottom: (t, d) => [t, height - 1 - d],
    left: (t, d) => [d, t],
    right: (t, d) => [width - 1 - d, t],
  };
  for (const [side, at] of Object.entries(sides)) {
    const len = side === "top" || side === "bottom" ? width : height;
    let bare = 0;
    let flat = 0;
    for (let r0 = 0; r0 < len; r0 += RUN) {
      let lo = 255;
      let hi = 0;
      for (let t = r0; t < Math.min(len, r0 + RUN); t++)
        for (let d = 0; d < D; d++) {
          const [x, y] = at(t, d);
          const i = (y * width + x) * 4;
          if (data[i + 3] < 0.98 * 255) bare += 1;
          const L = lum(i);
          lo = Math.min(lo, L);
          hi = Math.max(hi, L);
        }
      if (hi - lo < 3) flat += 1;
    }
    if (bare) problems.push(`${side}: ${bare} bare px`);
    if (flat) problems.push(`${side}: ${flat} flat run(s)`);
  }
  return problems;
}

const browser = await launch();
let failures = 0;
try {
  for (const name of ["butterfly", "spider", "octopus"]) {
    if (only && only !== name) continue;
    // A page that reloads mid-run (a dev-server rebuild) is run again from the start, once.
    for (let attempt = 0; attempt < 2; attempt++) {
    try {
    const key = `${ARM[name]}:card`;
    const context = await browser.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.addInitScript(STEPPER);
    // Vite may reload the page once on a cold start (dependency scan): wait it out.
    await page.goto(`${base}?c=${name}&view=card&fixed`);
    await page.waitForTimeout(3000);
    for (let i = 0; i < 400; i++) {
      try {
        if (await page.evaluate((k) => (window.__creatures?.[k]?.stats()?.frames ?? 0) > 1, key)) break;
        await step(page, 2);
      } catch {
        await page.waitForLoadState("load");
      }
      await page.waitForTimeout(20);
    }
    const tiles = [];
    let tested = 0;
    for (const [w, h] of SIZES) {
      await page.evaluate(([cw, ch]) => {
        const card = document.getElementById("card");
        card.style.setProperty("--card-w", `${cw}px`);
        card.style.setProperty("--card-h", `${ch}px`);
      }, [w, h]);
      await page.waitForTimeout(60);
      await step(page, 4);
      for (const [az, el] of PARALLAX)
        for (const follow of FOLLOW[name].flatMap((f) => PANS.map((p) => ({ ...f, ...p })))) {
          await page.evaluate(([k, f]) => window.__creatures[k].force(f), [key, { az, el, ...follow }]);
          await step(page, 150);
          const url = await page.evaluate((k) => window.__creatures[k].snapshot(), key);
          const png = Buffer.from(url.split(",")[1], "base64");
          const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
          const problems = check(data, info.width, info.height);
          tested += 1;
          const label = `${w}x${h} az${az} el${el} ${Object.entries(follow).map(([k, v]) => `${k}${v}`).join(" ")}`;
          if (problems.length) {
            failures += 1;
            console.log(`FAIL ${name} ${label}: ${problems.join("; ")}`);
          }
          // Thumbnail: the frame at a quarter size, outlined red on failure.
          const thumbW = Math.round(info.width / 4);
          const thumbH = Math.round(info.height / 4);
          const thumb = await sharp(png).flatten({ background: "#ff00ff" }).resize(thumbW, thumbH).extend({ top: 2, bottom: 2, left: 2, right: 2, background: problems.length ? "#ff2020" : "#2a2a2a" }).png().toBuffer();
          tiles.push({ thumb, w: thumbW + 4, h: thumbH + 4 });
        }
    }
    await page.evaluate((k) => window.__creatures[k].force(null), key);
    // The sheet: tiles in rows up to 1600 px wide.
    let x = 0;
    let y = 0;
    let rowH = 0;
    const comp = [];
    for (const t of tiles) {
      if (x + t.w > 1600) {
        x = 0;
        y += rowH + 4;
        rowH = 0;
      }
      comp.push({ input: t.thumb, left: x, top: y });
      x += t.w + 4;
      rowH = Math.max(rowH, t.h);
    }
    await sharp({ create: { width: 1600, height: y + rowH, channels: 3, background: "#000" } }).composite(comp).png().toFile(`${out}/worlds-edges-${name}.png`);
    console.log(`${name}: ${tested} configurations tested`);
    await context.close();
    break;
    } catch (error) {
      if (attempt === 1 || !String(error).includes("Execution context was destroyed")) throw error;
      console.log(`${name}: the page reloaded mid-run; running it again`);
    }
    }
  }
} finally {
  await browser.close();
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  else server.kill();
}
console.log(failures ? `${failures} configuration(s) failed` : "all edges covered");
process.exit(failures ? 1 : 0);
