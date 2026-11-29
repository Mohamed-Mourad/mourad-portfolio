// Gate 3 of prompt 05: the creature never leaves its card. For each creature at each card width
// (272, 405, 607, 959 px), on virtual 60 Hz time with ?fixed: 3 minutes of roaming, then every
// hover interaction and startle of worlds-scenarios.mjs, twice. The engine logs, per drawn frame,
// how far the creature's footprint (every part of it, as drawn with the frame follow's pan) goes
// past the card's rectangle, and how many frames come within 12 px of an edge.
// Gate: 0 px past the edge in every frame.
// Usage: node scripts/review/worlds-frame.mjs [outDir] [only] [roamSeconds]
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { launch } from "./browser.mjs";
import { STEPPER, step } from "./stepper.mjs";
import { SCENARIOS } from "./worlds-scenarios.mjs";

const out = process.argv[2] ?? "docs/design/mourad-com/screens";
const only = process.argv[3];
const ROAM_S = Number(process.argv[4] ?? 180);
const PORT = Number(process.env.PORT ?? 4332);
const WIDTHS = [272, 405, 607, 959];
const ARM = { butterfly: "studio", spider: "robotics", octopus: "labs" };
mkdirSync(out, { recursive: true });

const server = spawn(`pnpm --filter @mourad/creatures exec vite --config dev/vite.config.ts --port ${PORT}`, { shell: true, stdio: "ignore", env: { ...process.env, NO_HMR: "1" } });
const base = `http://localhost:${PORT}/`;
for (let i = 0; i < 120; i++) {
  if (await fetch(base).then((r) => r.ok).catch(() => false)) break;
  await new Promise((r) => setTimeout(r, 500));
}

const browser = await launch();
const rows = [];
let bad = 0;
try {
  for (const name of ["butterfly", "spider", "octopus"]) {
    if (only && only !== name) continue;
    const key = `${ARM[name]}:card`;
    for (const w of WIDTHS) {
      const context = await browser.newContext({ viewport: { width: Math.max(1200, w + 200), height: 900 }, deviceScaleFactor: 1 });
      const page = await context.newPage();
      page.on("pageerror", (e) => console.log(`[${name} ${w}] page error:`, String(e)));
      await page.addInitScript(STEPPER);
      await page.goto(`${base}?c=${name}&view=card&fixed&w=${w}`);
      await page.waitForTimeout(3000);
      for (let i = 0; i < 400; i++) {
        try {
          if (await page.evaluate((k) => (window.__creatures?.[k]?.stats()?.frames ?? 0) > 1, key)) break;
          await step(page, 2);
        } catch {
          await page.waitForLoadState("load");
        }
        await page.waitForTimeout(20);
      }
      const card = await page.locator("#card").boundingBox();
      const box = await page.locator("#slot").boundingBox();
      await page.mouse.move(card.x + card.width / 2, card.y + card.height + 80);
      for (let f = 0; f < ROAM_S * 60; f += 120) await step(page, 120);
      for (let round = 0; round < 2; round++)
        for (const scenario of SCENARIOS[name]) {
          await page.mouse.move(card.x + card.width / 2, card.y - 40);
          await step(page, 2);
          let held = null;
          for (let i = 0; i < scenario.frames; i++) {
            const probe = await page.evaluate((k) => window.__creatures[k].probe(), key);
            let at = held ?? (probe ? scenario.path(i, probe, { w: box.width, h: box.height }) : null);
            if (scenario.hold && at && !held && i > 0) held = at;
            if (at) {
              at = [Math.min(box.width - 2, Math.max(2, at[0])), Math.min(box.height - 2, Math.max(-(card.height - box.height) + 2, at[1]))];
              await page.mouse.move(box.x + at[0], box.y + at[1]);
            }
            await step(page, 1);
          }
          await page.mouse.move(card.x + card.width / 2, card.y + card.height + 80);
          await step(page, 120);
        }
      const log = await page.evaluate((k) => window.__creatures[k].frameLog(), key);
      const row = { name, w, frames: log.frames, maxOver: +log.maxOver.toFixed(2), nearShare: +((100 * log.nearFrames) / Math.max(1, log.frames)).toFixed(2) };
      if (log.maxOver > 0.5) bad += 1;
      rows.push(row);
      console.log(`${name} @${w}: ${row.frames} frames, max past edge ${row.maxOver} px, within 12 px of an edge ${row.nearShare}%${log.maxOver > 0.5 ? "  FAIL" : ""}`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  else server.kill();
}
writeFileSync(`${out}/worlds-frame${only ? `-${only}` : ""}.json`, JSON.stringify(rows, null, 2));
process.exit(bad ? 1 : 0);
