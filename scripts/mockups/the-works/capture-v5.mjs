// Captures of the works v5 stencil figure (prompt 11), the three sets the founder asked for:
//   1. each pose as a plain solid white silhouette, alone, at card size (1440 and 390);
//   2. the same poses with the line fill, in their scenes;
//   3. one 6 s loop of each card at 60 fps (the figure's gesture, the props at the key beat),
//      rendered frame by frame on this machine's GPU with the clock stepped at exactly 1/60 s.
// Needs the app on 4310 and preview.mjs on 4320.   node scripts/mockups/the-works/capture-v5.mjs
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { launch, glRenderer } from "../../review/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "../../../docs/design/mourad-com/screens");
mkdirSync(out, { recursive: true });
const ARMS = ["labs", "studio", "robotics"];
const STILL_AT = { labs: 2.8, studio: 3.8, robotics: 3.0 }; // the wiring reach; the arm stretched to the code; the glance up from the tablet
const browser = await launch();
console.log("GL:", await glRenderer(await browser.newPage()));

async function open(w, h, dpr, mode = "poses") {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://localhost:4320/?virtual&${mode}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
  await page.evaluate(() => {
    const a = document.querySelector("#arms");
    scrollTo(0, a.getBoundingClientRect().top + scrollY - 24);
  });
  await page.waitForTimeout(200);
  return { ctx, page, errors };
}
const seek = (page, t) =>
  page.evaluate((t) => {
    window.__works.reset({ zero: true });
    for (let i = 0; i < Math.round(t * 60); i++) window.__works.step(1 / 60, true);
    window.__works.step(0, true);
  }, t);

// Stills: each card at its pose's moment, at 1440 (1x) and 390 (3x): solid alone, then lines in the scene.
for (const [mode, tag] of [["solid", "solid"], ["poses", "lines"]])
  for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3]]) {
    const { ctx, page, errors } = await open(w, h, dpr, mode);
    for (const a of ARMS) {
      await seek(page, STILL_AT[a]);
      await page.locator(`a[data-arm="${a}"]`).screenshot({ path: join(out, `the-works-v5-${tag}-${a}-${w}.png`) });
    }
    console.log(tag, w, "errors:", errors);
    await ctx.close();
  }
// Loops: 6 s at 60 fps, 1440 @2x, all three together, then cropped per card.
{
  const { ctx, page, errors } = await open(1440, 900, 2);
  const geo = await page.evaluate(() => {
    const a = document.querySelector("#arms").getBoundingClientRect();
    const cards = {};
    for (const c of document.querySelectorAll("#arms a[data-arm]")) {
      const r = c.getBoundingClientRect();
      cards[c.dataset.arm] = { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
    }
    return { clip: { x: a.left, y: a.top, width: a.width, height: a.height }, cards };
  });
  await page.evaluate(() => window.__works.reset({ zero: true }));
  const dir = mkdtempSync(join(tmpdir(), "works5-"));
  for (let i = 0; i < 360; i++) {
    await page.evaluate(() => window.__works.step(1 / 60, true));
    writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.jpg`), await page.screenshot({ type: "jpeg", quality: 94, clip: geo.clip }));
  }
  const even = (v) => Math.floor((v * 2) / 2) * 2;
  const enc = (file, c) =>
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "f%05d.jpg"), "-vf", [c ? `crop=${even(c.w)}:${even(c.h)}:${even(c.x)}:${even(c.y)}` : null, "pad=ceil(iw/2)*2:ceil(ih/2)*2"].filter(Boolean).join(","), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-r", "60", join(out, file)]);
  for (const a of ARMS) enc(`the-works-v5-loop-${a}.mp4`, geo.cards[a]);
  enc("the-works-v5-loop-all.mp4");
  rmSync(dir, { recursive: true });
  console.log("loops errors:", errors);
  await ctx.close();
}
await browser.close();
console.log("done");
