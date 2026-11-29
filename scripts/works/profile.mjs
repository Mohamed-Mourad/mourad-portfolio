// CPU profile of one loop of an arm through the harness; prints the top self-time functions.
// Usage: node scripts/works/profile.mjs robotics [W]
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";
const arm = process.argv[2] ?? "robotics", W = Number(process.argv[3] ?? 342);
const h = await startHarness(4334);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
const cdp = await page.context().newCDPSession(page);
if (process.env.THROTTLE) await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(process.env.THROTTLE) });
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 200 });
await cdp.send("Profiler.start");
await page.evaluate(({ arm, W }) => window.timeLoop({ arm, W, dpr: 1, period: 3 }), { arm, W });
const { profile } = await cdp.send("Profiler.stop");
const self = new Map();
const dt = profile.timeDeltas;
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, i) => {
  const n = byId.get(id);
  const k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber + 1}`;
  self.set(k, (self.get(k) ?? 0) + (dt[i] ?? 0) / 1000);
});
const total = [...self.values()].reduce((a, b) => a + b, 0);
for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`${v.toFixed(0).padStart(7)} ms ${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`);
// hot lines (position ticks) in the scene and band files
const lines = new Map();
for (const n of profile.nodes) for (const pt of n.positionTicks ?? []) {
  const k = `${n.callFrame.url.split("/").pop()}:${pt.line}`;
  lines.set(k, (lines.get(k) ?? 0) + pt.ticks);
}
const tt = [...lines.values()].reduce((a, b) => a + b, 0);
console.log("-- hot lines");
for (const [k, v] of [...lines].sort((a, b) => b[1] - a[1]).slice(0, 14)) console.log(`${((v / tt) * 100).toFixed(1).padStart(5)}%  ${k}`);
await browser.close();
h.close();
