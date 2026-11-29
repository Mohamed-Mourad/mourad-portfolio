// Mockups for docs/design/mourad-com/09-the-works.md: stills of the three cards at rest (1440 and
// 390) and one storyboard per card (build key frames and one hover), drawn by works.js through the
// real @mourad/render engraving pass inside the running app's cards.
// Needs the production server on 4310 (scripts/review/serve.sh). Usage:
//   node scripts/mockups/the-works/capture.mjs [appUrl] [outDir]
import { createServer } from "node:http";
import { mkdirSync, readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import sharp from "sharp";
import { launch } from "../../review/browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const app = process.argv[2] ?? "http://localhost:4310";
const out = process.argv[3] ?? join(root, "docs/design/mourad-com/screens");
mkdirSync(out, { recursive: true });

// 1. @mourad/render, TypeScript to browser ES modules (no bundler: one file per module).
const lib = mkdtempSync(join(tmpdir(), "works-"));
mkdirSync(join(lib, "render"));
const src = join(root, "packages/render/src");
for (const f of readdirSync(src).filter((x) => x.endsWith(".ts"))) {
  let js = ts.transpileModule(readFileSync(join(src, f), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  js = js.replace(/from "\.\/(\w+)"/g, 'from "./$1.js"');
  writeFileSync(join(lib, "render", f.replace(/\.ts$/, ".js")), js);
}
writeFileSync(join(lib, "works.js"), readFileSync(join(here, "works.js")));

// 2. Serve them to the app's origin.
const server = createServer((req, res) => {
  try {
    const body = readFileSync(join(lib, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    res.writeHead(200, { "content-type": extname(req.url) === ".js" ? "text/javascript" : "application/octet-stream", "access-control-allow-origin": "*" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4320);
const WORKS = "http://localhost:4320/works.js";

const browser = await launch();
async function open(width, height, dpr) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(app, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  return { context, page };
}
const draw = (page, t, hover = {}) => page.evaluate(async ([url, t, hover]) => (await import(url)).mount({ t, hover }), [WORKS, t, hover]);

// 3. Stills at rest.
for (const [w, h, dpr] of [[1440, 900, 1], [390, 844, 2]]) {
  const { context, page } = await open(w, h, dpr);
  await draw(page, 99);
  await page.locator("#arms").screenshot({ path: join(out, `the-works-rest-${w}.png`) });
  await page.screenshot({ path: join(out, `the-works-rest-${w}-full.png`), fullPage: true });
  await context.close();
}

// 4. Storyboards, at 1440.
const FRAMES = [0.3, 0.9, 1.6, 2.4, 3.3, 4.2, 99];
const name = (t) => (t === 99 ? "rest" : `${t.toFixed(1)} s`);
const { context, page } = await open(1440, 900, 2);
const W = await page.locator('a[data-arm="robotics"] [data-works-band]').evaluate((el) => el.clientWidth);
const HOVER = { labs: { labs: "ic" }, studio: { studio: "check" }, robotics: { robotics: { x: W * 0.78, y: 92 } } };
const HOVER_NAME = { labs: "hover: probe on the microcontroller", studio: "hover: the workflow re-routes through check", robotics: "hover: the robot plans to the spot" };
for (const arm of ["labs", "studio", "robotics"]) {
  const card = page.locator(`a[data-arm="${arm}"]`);
  const tiles = [];
  for (const t of FRAMES) {
    await draw(page, t);
    tiles.push({ png: await card.screenshot(), label: name(t) });
  }
  await draw(page, 99, HOVER[arm]);
  tiles.push({ png: await card.screenshot(), label: HOVER_NAME[arm] });
  await draw(page, 99);
  // Compose: 4 across, a caption under each tile.
  const meta = await sharp(tiles[0].png).metadata();
  const tw = meta.width, th = meta.height, cap = 56, gap = 24, cols = 4;
  const rows = Math.ceil(tiles.length / cols);
  const sheet = sharp({ create: { width: cols * tw + (cols + 1) * gap, height: rows * (th + cap) + (rows + 1) * gap, channels: 3, background: "#0c0c0d" } });
  const layers = [];
  tiles.forEach((tile, i) => {
    const x = gap + (i % cols) * (tw + gap), y = gap + Math.floor(i / cols) * (th + cap + gap);
    layers.push({ input: tile.png, left: x, top: y });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${tw}" height="${cap}"><text x="0" y="36" font-family="Consolas, monospace" font-size="26" fill="#b9b8b2">${tile.label}</text></svg>`;
    layers.push({ input: Buffer.from(svg), left: x, top: y + th });
  });
  await sheet.composite(layers).png().toFile(join(out, `the-works-storyboard-${arm}.png`));
  console.log(`storyboard ${arm}: ${tiles.length} frames`);
}
await context.close();

// 5. The cold-test stimulus (09, section 9): 1440 by 900, scrolled so the three cards are whole,
// the works at rest; and a 10 s video of the same view: the build (under 5 s), then rest.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir: lib, size: { width: 1440, height: 900 } } });
  const page = await ctx.newPage();
  await page.goto(app, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await draw(page, 0);
  const y = await page.evaluate(() => Math.max(0, document.querySelector("#arms").getBoundingClientRect().bottom + scrollY + 32 - innerHeight));
  await page.evaluate((y) => scrollTo(0, y), y);
  await page.waitForTimeout(300);
  await page.evaluate(async (url) => {
    const w = await import(url);
    const t0 = performance.now();
    await new Promise((done) => {
      const tick = async () => {
        const t = (performance.now() - t0) / 1000;
        await w.mount({ t: Math.min(t, 99) });
        if (t < 10) requestAnimationFrame(tick);
        else done();
      };
      tick();
    });
  }, WORKS);
  await draw(page, 99);
  await page.screenshot({ path: join(out, "the-works-test-stimulus-1440.png") });
  const video = page.video();
  await ctx.close();
  const { copyFileSync } = await import("node:fs");
  copyFileSync(await video.path(), join(out, "the-works-test-stimulus-1440.webm"));
}
await browser.close();
server.close();
console.log("done");
