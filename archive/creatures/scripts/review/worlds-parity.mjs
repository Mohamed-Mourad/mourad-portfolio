// Gate 2 (prompt 04): parity of each world with its prototype. The prototype side is the
// reference set (worlds-ref.mjs, run first); this captures the app's card with the same
// scenarios, the same pointer and the same 240 px band, on virtual 60 Hz time with ?fixed,
// and writes side-by-side sheets and videos.
//
// Usage: node scripts/review/worlds-parity.mjs [appUrl] [outDir] [only]   (app on its production server)
// Writes per creature:
//   worlds-app-<creature>-*.png/.webm      the app's band, same names as worlds-ref-*
//   worlds-parity-<creature>-sheet.png     rows per scenario: prototype stills | app stills
//   worlds-parity-<creature>-<scenario>.webm  prototype left, app right
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { launch } from "./browser.mjs";
import { STEPPER, step } from "./stepper.mjs";
import { SCENARIOS, runRoam, runScenario } from "./worlds-scenarios.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
const only = process.argv[4];
mkdirSync(out, { recursive: true });
const ARM = { butterfly: "studio", spider: "robotics", octopus: "labs" };
/** The still's warm-up in the port (06, section 7): the app starts this far in. */
const PRIME_S = { butterfly: 4, spider: 6, octopus: 8 };

const browser = await launch();

async function open(name, { warm = 0, reduced = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && console.log(`[${name}] console:`, m.text()));
  await page.addInitScript(STEPPER);
  const w = Math.max(0, warm - PRIME_S[name]);
  await page.goto(`${app}?fixed${w ? `&warm=${w}` : ""}`, { waitUntil: "load" });
  await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
  const arm = ARM[name];
  const card = page.locator(`a[data-arm="${arm}"]`);
  if (reduced) {
    // Reduced: nothing mounts until the card is approached.
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y - 100);
  }
  for (let i = 0; i < 600; i++) {
    if (await page.evaluate((k) => (window.__creatures?.[k]?.stats()?.frames ?? 0) > 1, `${arm}:card`).catch(() => false)) break;
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  return { context, page, card: await card.boundingBox(), box: await card.locator("[data-creature-slot]").boundingBox(), key: `${arm}:card` };
}

const ffmpeg = (args) => execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args]);

for (const name of ["butterfly", "spider", "octopus"]) {
  if (only && only !== name) continue;
  const tag = `worlds-app-${name}`;
  {
    const { context, page, box } = await open(name);
    await page.screenshot({ path: `${out}/${tag}-rest-0s.png`, clip: box });
    await runRoam(page, { box, out, name: tag });
    await context.close();
  }
  for (const scenario of SCENARIOS[name]) {
    const { context, page, box, card, key } = await open(name, { warm: scenario.warm });
    await runScenario(page, { getProbe: () => page.evaluate((k) => window.__creatures[k].probe(), key), box, card, out, name: tag, scenario });
    console.log(`${name} ${scenario.name}`);
    await context.close();
  }
  {
    const { context, page, box, card } = await open(name, { reduced: true });
    await page.screenshot({ path: `${out}/${tag}-reduced.png`, clip: box });
    await page.mouse.move(card.x + card.width * 0.7, box.y + box.height * 0.4);
    await page.waitForTimeout(300);
    await step(page, 20);
    await page.screenshot({ path: `${out}/${tag}-reduced-hover.png`, clip: box });
    await context.close();
  }
  // Sheets and side-by-side videos.
  const ref = `worlds-ref-${name}`;
  const rows = [["rest-0s"], ["roam-02s", "roam-05s", "roam-08s"], ...SCENARIOS[name].map((s) => [1, 2, 3].map((k) => `${s.name}-${k}`)), ["reduced", "reduced-hover"]];
  const tmp = `${out}/_sheet-${name}`;
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp, { recursive: true });
  const rowFiles = [];
  rows.forEach((cols, r) => {
    const files = cols.flatMap((c) => [`${out}/${ref}-${c}.png`, `${out}/${tag}-${c}.png`]).filter((f) => existsSync(f));
    if (files.length < 2) return;
    const file = `${tmp}/row${r}.png`;
    const inputs = files.flatMap((f) => ["-i", f]);
    // Scale every tile to 405 x 240 so the row lines up; prototype then app, per column.
    const scaled = files.map((_, i) => `[${i}:v]scale=405:240[s${i}]`).join(";");
    const pad = 6 - files.length; // at most three pairs per row
    ffmpeg([...inputs, "-filter_complex", `${scaled};${files.map((_, i) => `[s${i}]`).join("")}hstack=inputs=${files.length}${pad > 0 ? `,pad=${405 * 6}:240:0:0:black` : ""}[o]`, "-map", "[o]", file]);
    rowFiles.push(file);
  });
  ffmpeg([...rowFiles.flatMap((f) => ["-i", f]), "-filter_complex", `${rowFiles.map((_, i) => `[${i}:v]`).join("")}vstack=inputs=${rowFiles.length}[o]`, "-map", "[o]", `${out}/worlds-parity-${name}-sheet.png`]);
  rmSync(tmp, { recursive: true, force: true });
  for (const v of ["roam", ...SCENARIOS[name].map((s) => s.name)]) {
    const a = `${out}/${ref}-${v}.webm`;
    const b = `${out}/${tag}-${v}.webm`;
    if (existsSync(a) && existsSync(b)) ffmpeg(["-i", a, "-i", b, "-filter_complex", "[0:v]scale=405:240[a];[1:v]scale=405:240[b];[a][b]hstack=inputs=2[o]", "-map", "[o]", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "32", `${out}/worlds-parity-${name}-${v}.webm`]);
  }
  console.log(`${name} parity written`);
}
await browser.close();
