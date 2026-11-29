// Main-thread cost of one band frame, per arm, across one loop: the harness page, real scenes.
// Usage: node scripts/works/perf.mjs [--throttle=4] [--w=342,405] [--dpr=1,2]
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const throttle = Number(arg("throttle", "1"));
const widths = arg("w", "342,405").split(",").map(Number);
const dprs = arg("dpr", "1,2").split(",").map(Number);
const h = await startHarness(4333);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
if (throttle > 1) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: throttle });
}
const res = [];
for (const arm of ["labs", "studio", "robotics"])
  for (const W of widths)
    for (const dpr of dprs) {
      const ms = await page.evaluate(({ arm, W, dpr }) => window.timeLoop({ arm, W, dpr, period: W < 480 ? 3 : 4 }), { arm, W, dpr });
      const s = [...ms].sort((a, b) => a - b);
      res.push({ arm, W, dpr, p50: +s[Math.floor(s.length / 2)].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), max: +s[s.length - 1].toFixed(2) });
    }
console.table(res);
console.log(`CPU throttle ${throttle}x`);
await browser.close();
h.close();
