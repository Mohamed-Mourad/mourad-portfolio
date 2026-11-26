// Budget gate: JS transferred before the hero's WebGL chunk, and JS at load (PRODUCT.md: < 200 KB
// before WebGL). Desktop pointer at 1440, production server. Sizes are bytes on the wire (gzip/br).
// Usage: node scripts/review/jsbudget.mjs [baseUrl]
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const browser = await launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
const client = await context.newCDPSession(page);
await client.send("Network.enable");
const reqs = new Map();
client.on("Network.responseReceived", (e) => reqs.set(e.requestId, { url: e.response.url, type: e.type, t: e.timestamp }));
client.on("Network.loadingFinished", (e) => {
  const r = reqs.get(e.requestId);
  if (r) r.bytes = e.encodedDataLength;
});
let loadT = 0;
client.on("Page.loadEventFired", (e) => (loadT = e.timestamp));
await client.send("Page.enable");
await page.goto(base, { waitUntil: "load" });
await page.mouse.move(700, 300);
await page.waitForTimeout(6000);
const js = [...reqs.values()].filter((r) => r.type === "Script" && r.bytes);
// The WebGL chunk is the first script that carries three.js.
let glT = Infinity;
for (const r of js) {
  const body = await page.evaluate(async (u) => (await fetch(u)).text(), r.url).catch(() => "");
  if (/WebGLRenderer|THREE\.WebGL|webglcontextlost/.test(body) && /three/i.test(body.slice(0, 400000))) glT = Math.min(glT, r.t);
  r.gl = /WebGLRenderer/.test(body);
}
const kb = (list) => (list.reduce((s, r) => s + r.bytes, 0) / 1024).toFixed(1);
const before = js.filter((r) => r.t < glT && !r.gl);
const atLoad = js.filter((r) => r.t <= loadT);
console.log(`JS at load: ${kb(atLoad)} KB (${atLoad.length} files)`);
console.log(`JS before WebGL: ${kb(before)} KB (${before.length} files)${glT === Infinity ? " (no WebGL chunk seen)" : ""}`);
console.log(`All JS after 6 s: ${kb(js)} KB (${js.length} files)`);
for (const r of js.sort((a, b) => a.t - b.t)) console.log(`  ${(r.bytes / 1024).toFixed(1).padStart(6)} KB ${r.gl ? "GL " : "   "}${r.t <= loadT ? "load" : "late"} ${r.url.replace(/^.*\/_next\//, "")}`);
await browser.close();
