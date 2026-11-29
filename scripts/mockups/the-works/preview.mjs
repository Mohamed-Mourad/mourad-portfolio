// The works prototype, live in the running app (dev only, NOT the build): proxies the production
// server and injects the prototype into the page. v3 (prompt 09, default): scripted loops; keys
// M reduced motion · P stop/play · T technique test; query ?reduced, ?technique. WORKS=v2 serves
// the v2 interactive prototype (prompt 08) instead.
// Usage:  sh scripts/review/serve.sh   then   node scripts/mockups/the-works/preview.mjs  → http://localhost:4320
import { createServer, request } from "node:http";
import { mkdirSync, readFileSync, readdirSync, writeFileSync, mkdtempSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "../../..");
const upstream = { host: "localhost", port: Number(process.env.APP_PORT ?? 4310) };
const port = Number(process.env.PORT ?? 4320);

/** @mourad/render as browser ES modules, next to the prototype's own modules. Rebuilt per request in dev. */
export function buildLib() {
  const lib = mkdtempSync(join(tmpdir(), "works-"));
  mkdirSync(join(lib, "render"));
  const src = join(root, "packages/render/src");
  for (const f of readdirSync(src).filter((x) => x.endsWith(".ts"))) {
    let js = ts.transpileModule(readFileSync(join(src, f), "utf8"), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
    js = js.replace(/from "\.\/(\w+)"/g, 'from "./$1.js"');
    writeFileSync(join(lib, "render", f.replace(/\.ts$/, ".js")), js);
  }
  const v = ["v2", "v3", "v4", "v5", "v6"].includes(process.env.WORKS) ? process.env.WORKS : "v7";
  for (const f of readdirSync(join(here, v)).filter((x) => x.endsWith(".js"))) writeFileSync(join(lib, f), readFileSync(join(here, v, f)));
  // v2's modules under v2/ (the v3 technique test imports its figure).
  mkdirSync(join(lib, "v2"));
  for (const f of readdirSync(join(here, "v2")).filter((x) => x.endsWith(".js"))) writeFileSync(join(lib, "v2", f), readFileSync(join(here, "v2", f), "utf8").split('"./render/').join('"../render/'));
  return lib;
}

const BOOT = `<script type="module" src="/__works/proto.js"></script>`;

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}` || process.argv[1].endsWith("preview.mjs")) {
  let lib = buildLib();
  createServer((req, res) => {
    if (req.url.startsWith("/__works/")) {
      if (req.url.startsWith("/__works/proto.js")) lib = buildLib(); // pick up edits on reload
      try {
        const body = readFileSync(join(lib, req.url.slice("/__works/".length).split("?")[0]));
        res.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-store" }).end(body);
      } catch {
        res.writeHead(404).end();
      }
      return;
    }
    const up = request({ ...upstream, path: req.url, method: req.method, headers: { ...req.headers, host: `localhost:${upstream.port}`, "accept-encoding": "identity" } }, (r) => {
      const html = (r.headers["content-type"] ?? "").includes("text/html");
      if (!html) {
        res.writeHead(r.statusCode, r.headers);
        r.pipe(res);
        return;
      }
      const chunks = [];
      r.on("data", (c) => chunks.push(c));
      r.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8").replace("</body>", `${BOOT}</body>`);
        const headers = { ...r.headers };
        delete headers["content-length"];
        res.writeHead(r.statusCode, headers).end(body);
      });
    });
    up.on("error", () => res.writeHead(502).end("Start the app first: sh scripts/review/serve.sh"));
    req.pipe(up);
  }).listen(port, () => console.log(`works prototype on http://localhost:${port}`));
}
