// Captures of the works v6 (prompt 12): the three cards' key-beat stills at 1440 and 390, and one
// full loop of each card at 60 fps (13.2 s, the longest loop, each card from its own loop's start),
// rendered frame by frame on this machine's GPU with the clock stepped at exactly 1/60 s.
// Needs the app on 4310 and preview.mjs on 4320.   node scripts/mockups/the-works/capture-v6.mjs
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
const browser = await launch();
console.log("GL:", await glRenderer(await browser.newPage()));

async function open(w, h, dpr, q) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(`http://localhost:4320/?virtual${q}`, { waitUntil: "load" });
  await page.waitForFunction(() => window.__worksReady, null, { timeout: 20000 });
  await page.evaluate(() => {
    const a = document.querySelector("#arms");
    scrollTo(0, a.getBoundingClientRect().top + scrollY - 24);
  });
  await page.waitForTimeout(200);
  return { ctx, page, errors };
}

// Key-beat stills (the reduced-motion frame): the three cards together, and each card alone.
for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 3]]) {
  const { ctx, page, errors } = await open(w, h, dpr, "&reduced");
  await page.evaluate(() => window.__works.step(1 / 60, true));
  await page.locator("#arms").screenshot({ path: join(out, `the-works-v6-key-${w}.png`) });
  for (const a of ARMS) await page.locator(`a[data-arm="${a}"]`).screenshot({ path: join(out, `the-works-v6-key-${a}-${w}.png`) });
  console.log("stills", w, "errors:", errors);
  await ctx.close();
}
// One loop of each card at 60 fps.
{
  const { ctx, page, errors } = await open(1440, 900, 2, "");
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
  const dir = mkdtempSync(join(tmpdir(), "works6-"));
  const n = Math.round(13.2 * 60);
  for (let i = 0; i < n; i++) {
    await page.evaluate(() => window.__works.step(1 / 60, true));
    writeFileSync(join(dir, `f${String(i).padStart(5, "0")}.jpg`), await page.screenshot({ type: "jpeg", quality: 94, clip: geo.clip }));
  }
  const even = (v) => Math.floor((v * 2) / 2) * 2;
  const enc = (file, c, secs) =>
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "60", "-i", join(dir, "f%05d.jpg"), ...(secs ? ["-t", String(secs)] : []), "-vf", [c ? `crop=${even(c.w)}:${even(c.h)}:${even(c.x)}:${even(c.y)}` : null, "pad=ceil(iw/2)*2:ceil(ih/2)*2"].filter(Boolean).join(","), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "17", "-r", "60", join(out, file)]);
  const LOOP = { labs: 12, studio: 13.2, robotics: 12.6 };
  for (const a of ARMS) enc(`the-works-v6-loop-${a}.mp4`, geo.cards[a], LOOP[a]);
  enc("the-works-v6-loop-all.mp4");
  rmSync(dir, { recursive: true });
  console.log("loops errors:", errors);
  await ctx.close();
}
await browser.close();
console.log("done");
