// Seams: every loop must meet itself with no visible jump. For each arm, the change from the
// loop's last 30 fps frame to its first is compared with the ordinary frame-to-frame change
// through the loop. Pass: the seam step is no bigger than 1.5x the 90th-percentile ordinary step
// (plus a floor of 0.2% of pixels, for loops that are still at the seam).
// Usage: node scripts/works/seams.mjs
import sharp from "sharp";
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";
const LOOPS = { labs: 11, studio: 10, robotics: 11 };
const W = 400, dt = 1 / 30;
const h = await startHarness(4337);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
const frame = async (arm, t) => {
  const url = await page.evaluate((o) => window.render(o), { arm, t, W });
  return (await sharp(Buffer.from(url.split(",")[1], "base64")).raw().toBuffer());
};
const step = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 48) n++;
  return (n / (a.length / 4)) * 100;
};
let ok = true;
for (const [arm, L] of Object.entries(LOOPS)) {
  const steps = [];
  for (let k = 0; k < 24; k++) {
    const t = (k / 24) * L + 0.21;
    steps.push(step(await frame(arm, t), await frame(arm, t + dt)));
  }
  steps.sort((a, b) => a - b);
  const p90 = steps[Math.floor(steps.length * 0.9)];
  const seam = step(await frame(arm, L - dt), await frame(arm, 0));
  const pass = seam <= Math.max(0.2, 1.5 * p90);
  ok &&= pass;
  console.log(`${arm}: seam ${seam.toFixed(3)}% of pixels changed; ordinary steps p90 ${p90.toFixed(3)}% → ${pass ? "pass" : "FAIL"}`);
}
await browser.close();
h.close();
process.exit(ok ? 0 : 1);
