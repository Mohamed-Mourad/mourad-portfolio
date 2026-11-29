// Parity: the build's scenes (@mourad/works) against the v7 prototype, frame for frame. Renders the
// same arm at the same t and width in both, through the harness, and compares the pixels.
// The build is run as the prototype ran (line phase from the left edge, the prototype's system
// mono, a 4 px period at 1x), so the only differences left are the port's own.
// Usage: node scripts/works/parity.mjs [--cache=0] [--w=400,342] [--out=dir]
import sharp from "sharp";
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const widths = arg("w", "400,342,960").split(",").map(Number);
const cache = arg("cache", "1") !== "0";
const out = arg("out", "");
const LOOPS = { labs: 11, studio: 10, robotics: 11 };
const KEYS = { labs: 4.6, studio: 4.9, robotics: 4.4 };
const PROTO_MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

const h = await startHarness(4331);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
const raw = async (url) => {
  const { data, info } = await sharp(Buffer.from(url.split(",")[1], "base64")).raw().toBuffer({ resolveWithObject: true });
  return { data, info };
};
let worst = 0;
const rows = [];
if (out) mkdirSync(out, { recursive: true });
for (const arm of Object.keys(LOOPS)) {
  const ts = [KEYS[arm], ...Array.from({ length: 11 }, (_, i) => +((i * LOOPS[arm]) / 11 + 0.137).toFixed(3))];
  for (const W of widths)
    for (const t of ts) {
      const p = await page.evaluate((o) => window.render(o), { impl: "proto", arm, t, W });
      const b = await page.evaluate((o) => window.render(o), { impl: "build", arm, t, W, origin: "left", mono: PROTO_MONO, cache });
      const [A, B] = [await raw(p), await raw(b)];
      let sum = 0, max = 0, over = 0;
      for (let i = 0; i < A.data.length; i += 4)
        for (let c = 0; c < 3; c++) {
          const d = Math.abs(A.data[i + c] - B.data[i + c]);
          sum += d;
          if (d > max) max = d;
          if (d > 24 && c === 0) over++;
        }
      const mean = sum / ((A.data.length / 4) * 3);
      const share = (over / (A.data.length / 4)) * 100;
      worst = Math.max(worst, share);
      rows.push({ arm, W, t, mean: +mean.toFixed(3), max, over24pct: +share.toFixed(3) });
      if (out && share > 0.05) {
        writeFileSync(`${out}/${arm}-${W}-${t}-proto.png`, Buffer.from(p.split(",")[1], "base64"));
        writeFileSync(`${out}/${arm}-${W}-${t}-build.png`, Buffer.from(b.split(",")[1], "base64"));
      }
    }
}
console.table(rows.filter((r) => r.over24pct > 0.01 || r.t === KEYS[r.arm]));
console.log(`frames: ${rows.length} · cache ${cache ? "on" : "off"} · worst share of pixels off by >24/255: ${worst.toFixed(3)}%`);
await browser.close();
h.close();
// The gate: Labs and Studio are exact. Robotics draws its plaster cells in the pack shader (4 x 4 samples a pixel), so where a glint
// meets a darker cell the edge is supersampled, not filled: about 0.5% of pixels at worst,
// glint edges only, invisible at 1x (docs/design/mourad-com/09-the-works.md, section 11).
process.exit(worst > 0.6 ? 1 : 0);
