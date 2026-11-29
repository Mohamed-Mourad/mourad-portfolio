// The works harness: serves @mourad/render, @mourad/works (transpiled to browser modules) and the v7
// prototype side by side, with one page that renders a band at a given arm, time, width and pixel
// ratio and hands it back as PNG. Used by stills.mjs (the first-paint stills) and parity.mjs (the
// build against the prototype). Dev only; never part of the app.
//   import { startHarness } from "./harness.mjs"; const h = await startHarness(); ... h.close()
import { createServer } from "node:http";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../..");
const geist = (() => {
  const pnpm = join(root, "node_modules/.pnpm");
  const dir = readdirSync(pnpm).find((d) => d.startsWith("geist@"));
  return join(pnpm, dir, "node_modules/geist/dist/fonts/geist-mono");
})();

function transpile(file) {
  let js = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  js = js.replace(/from "@mourad\/render"/g, 'from "/render/index.js"');
  js = js.replace(/from "(\.\.?\/[\w/]+)"/g, (m, p) => {
    const base = join(dirname(file), p);
    if (existsSync(base + ".ts")) return `from "${p}.js"`;
    if (existsSync(join(base, "index.ts"))) return `from "${p}/index.js"`;
    return m;
  });
  return js;
}

const PAGE = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:"Geist Mono";src:url(/font/GeistMono-Variable.woff2) format("woff2");font-weight:100 900}
html{background:#121212}body{margin:0}canvas{display:block}</style>
<span style="font:600 7px 'Geist Mono'">01</span>
<script type="module">
import { Band2D, SCENES } from "/works/index.js";
const proto = {};
window.render = async ({ impl = "build", arm, t, W, dpr = 1, period = 4, cache = true, origin = "centre", mono = '"Geist Mono", ui-monospace, monospace', format = "png" }) => {
  await document.fonts.load("600 7px 'Geist Mono'");
  await document.fonts.ready;
  const host = document.createElement("div");
  host.style.cssText = "position:relative;width:" + W + "px;height:240px";
  document.body.append(host);
  const canvas = document.createElement("canvas"), overlay = document.createElement("canvas");
  overlay.style.cssText = "position:absolute;left:0;top:0";
  host.append(canvas, overlay);
  let out;
  if (impl === "proto") {
    if (!proto.Band2D) {
      proto.Band2D = (await import("/proto/band2d.js")).Band2D;
      proto.scenes = { labs: (await import("/proto/labs.js")).labs, studio: (await import("/proto/studio.js")).studio, robotics: (await import("/proto/robotics.js")).robotics };
    }
    const b = new proto.Band2D(canvas, arm, { dpr });
    await b.ready();
    b.draw(proto.scenes[arm], t, W);
    out = b.composite();
    b.overlay.remove();
  } else {
    const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substring(i, i + 2), 16) / 255);
    const acc = { labs: "#2f6bff", studio: "#ff6a4d", robotics: "#ffd21f" }[arm];
    const pal = { paper: hex("#f4f4f1"), bg: hex("#121212"), accent: hex(acc), period, mono };
    const b = new Band2D(canvas, overlay, pal, { dpr, origin, preserve: true, cache });
    await b.ready();
    const tt = ((t % SCENES[arm].loop) + SCENES[arm].loop) % SCENES[arm].loop;
    b.draw(SCENES[arm], tt, W);
    out = b.composite();
    b.dispose();
  }
  host.remove();
  return out.toDataURL("image/" + format);
};
// Times band.draw over one loop at 30 fps steps (the unhovered rate), after a warm-up.
window.timeLoop = async ({ arm, W, dpr = 1, period = 4 }) => {
  await document.fonts.ready;
  const host = document.createElement("div");
  host.style.cssText = "position:relative;width:" + W + "px;height:240px";
  document.body.append(host);
  const canvas = document.createElement("canvas"), overlay = document.createElement("canvas");
  host.append(canvas, overlay);
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substring(i, i + 2), 16) / 255);
  const acc = { labs: "#2f6bff", studio: "#ff6a4d", robotics: "#ffd21f" }[arm];
  const b = new Band2D(canvas, overlay, { paper: hex("#f4f4f1"), bg: hex("#121212"), accent: hex(acc), period, mono: '"Geist Mono", monospace' }, { dpr });
  await b.ready();
  const L = SCENES[arm].loop, ms = [];
  for (let i = 0; i < 10; i++) b.draw(SCENES[arm], i / 30, W);
  for (let t = 0; t < L; t += 1 / 30) {
    const t0 = performance.now();
    b.draw(SCENES[arm], t, W);
    ms.push(performance.now() - t0);
    if (ms.length % 15 === 0) await new Promise((r) => requestAnimationFrame(r));
  }
  b.dispose();
  host.remove();
  return ms;
};
window.ready = true;
</script>`;

export function startHarness(port = 4330) {
  const server = createServer((req, res) => {
    const url = req.url.split("?")[0];
    const send = (body, type) => res.writeHead(200, { "content-type": type, "cache-control": "no-store" }).end(body);
    try {
      if (url === "/" || url === "/index.html") return send(PAGE, "text/html");
      if (url.startsWith("/font/")) return send(readFileSync(join(geist, url.slice(6))), "font/woff2");
      if (url.startsWith("/render/")) return send(transpile(join(root, "packages/render/src", url.slice(8).replace(/\.js$/, ".ts"))), "text/javascript");
      if (url.startsWith("/works/")) return send(transpile(join(root, "packages/works/src", url.slice(7).replace(/\.js$/, ".ts"))), "text/javascript");
      if (url.startsWith("/proto/render/")) return send(transpile(join(root, "packages/render/src", url.slice(14).replace(/\.js$/, ".ts"))).replace(/\/render\/index\.js/g, "./index.js"), "text/javascript");
      if (url.startsWith("/proto/")) return send(readFileSync(join(root, "scripts/mockups/the-works/v7", url.slice(7))), "text/javascript");
    } catch (e) {
      return res.writeHead(404).end(String(e));
    }
    res.writeHead(404).end();
  });
  return new Promise((resolve) => server.listen(port, () => resolve({ url: `http://localhost:${port}/`, close: () => server.close() })));
}

if (process.argv[1] && extname(process.argv[1]) && fileURLToPath(import.meta.url) === process.argv[1]) {
  const h = await startHarness();
  console.log(`works harness on ${h.url}`);
}
