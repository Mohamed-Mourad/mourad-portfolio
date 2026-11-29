// Review gate 2 (parity): each prototype's card and the app's card, same size, same pointer
// path, on virtual 60 Hz time with ?fixed. Writes, per creature:
//   parity-<creature>-sheet.png   rows: prototype / app; columns: rest, mid-wake, awake, awake, after leave
//   parity-<creature>.webm        the two frame sequences side by side (prototype left, app right)
// Usage: node scripts/review/creatures-parity.mjs [appUrl] [outDir]   (app on the production server)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";
import { captureCreature } from "./creature-capture.mjs";
import { STEPPER, step } from "./stepper.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const out = process.argv[3] ?? "docs/design/mourad-com/screens";
const tmp = `${out}/_parity`;
mkdirSync(tmp, { recursive: true });
const ARM = { butterfly: "studio", spider: "robotics", octopus: "labs" };
const PICK = [
  ["rest", null],
  ["mid-wake", 60],
  ["awake-1", 140],
  ["awake-2", 240],
  ["after-leave", 419],
];

const browser = await launch();

/** Steps virtual time while real time passes, so chunk downloads and idle callbacks land. */
async function pump(page, until, max = 400) {
  for (let i = 0; i < max; i++) {
    if (await page.evaluate(until).catch(() => false)) return true;
    await step(page, 4);
    await page.waitForTimeout(25);
  }
  return false;
}

for (const [name, arm] of Object.entries(ARM)) {
  // ---- the prototype
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.addInitScript(STEPPER);
    await page.goto(pathToFileURL(`experiments/creatures/${name}/index.html`).href + "?fixed");
    await page.addStyleTag({ content: ".stage{display:none} .card{width:405px} .slot{height:240px;min-height:240px;flex:none}" });
    await page.evaluate(() => document.fonts.ready);
    await captureCreature(page, { card: page.locator("#card"), slot: page.locator("#slot"), out: tmp, name: `proto-${name}`, keepFrames: true });
    await context.close();
  }
  // ---- the app
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.addInitScript(STEPPER);
    await page.goto(`${app}?fixed`, { waitUntil: "load" });
    await pump(page, () => !!document.querySelector("#arms canvas"), 200);
    const card = page.locator(`a[data-arm="${arm}"]`);
    const slot = card.locator("[data-creature-slot]");
    await slot.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y - 80);
    const live = await pump(page, () => !!document.querySelector(`a[data-arm] [data-creature-slot][data-live]`));
    if (!live) console.warn(`${name}: the app's creature never went live`);
    await captureCreature(page, { card, slot, out: tmp, name: `app-${name}`, keepFrames: true });
    await context.close();
  }
  // ---- side by side
  const frame = (who, i) => (i === null ? `${tmp}/${who}-${name}-rest.png` : `${tmp}/${who}-${name}-hover.frames/${String(i).padStart(4, "0")}.png`);
  const args = ["-y", "-loglevel", "error"];
  for (const who of ["proto", "app"]) for (const [, i] of PICK) args.push("-i", frame(who, i));
  const n = PICK.length;
  // Same height; the widths differ by a pixel or two (403 vs 405): pad each to 405.
  let filter = "";
  for (let k = 0; k < 2 * n; k++) filter += `[${k}:v]pad=405:240:0:0:black[p${k}];`;
  filter += `${[...Array(n).keys()].map((k) => `[p${k}]`).join("")}hstack=${n}[top];`;
  filter += `${[...Array(n).keys()].map((k) => `[p${n + k}]`).join("")}hstack=${n}[bottom];[top][bottom]vstack=2`;
  execFileSync("ffmpeg", [...args, "-filter_complex", filter, `${out}/parity-${name}-sheet.png`]);
  execFileSync("ffmpeg", [
    "-y", "-loglevel", "error",
    "-framerate", "60", "-i", `${tmp}/proto-${name}-hover.frames/%04d.png`,
    "-framerate", "60", "-i", `${tmp}/app-${name}-hover.frames/%04d.png`,
    "-filter_complex", "[0:v]pad=405:240:0:0:black[a];[1:v]pad=405:240:0:0:black[b];[a][b]hstack=2",
    "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "30", "-pix_fmt", "yuv420p", `${out}/parity-${name}.webm`,
  ]);
  console.log(`${name}: parity sheet and video written`);
}
await browser.close();
rmSync(tmp, { recursive: true, force: true });
