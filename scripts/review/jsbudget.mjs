// Budget gate: JS transferred before WebGL, on every page (PRODUCT.md: < 200 KB before WebGL).
// A WebGL chunk is the hero's three.js scene or the works (raw WebGL2). Pages without WebGL count
// all the JS they load in 6 s. Desktop pointer at 1440, production server. Bytes on the wire.
// Usage: node scripts/review/jsbudget.mjs [baseUrl]
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const PAGES = ["/", "/about", "/contact", "/privacy", "/this-page-does-not-exist"];
const LIMIT_KB = 200;
const browser = await launch();
let failed = false;

for (const path of PAGES) {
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
  await page.goto(base + path, { waitUntil: "load" });
  await page.mouse.move(700, 300);
  await page.evaluate(() => document.querySelector("#arms")?.scrollIntoView({ block: "end" }));
  await page.waitForTimeout(6000);
  const js = [...reqs.values()].filter((r) => r.type === "Script" && r.bytes);
  let glT = Infinity;
  for (const r of js) {
    const body = await page.evaluate(async (u) => (await fetch(u)).text(), r.url).catch(() => "");
    r.gl = /WebGLRenderer/.test(body) || /getContext\(\s*["']webgl2["']/.test(body);
    if (r.gl) glT = Math.min(glT, r.t);
  }
  const kb = (list) => list.reduce((s, r) => s + r.bytes, 0) / 1024;
  const before = js.filter((r) => r.t < glT && !r.gl);
  const total = kb(before);
  const ok = total < LIMIT_KB;
  failed ||= !ok;
  console.log(`${ok ? "pass" : "FAIL"}  ${path}: ${total.toFixed(1)} KB before WebGL (${before.length} files)${glT === Infinity ? ", no WebGL on this page" : ""}; all JS in 6 s ${kb(js).toFixed(1)} KB`);
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
