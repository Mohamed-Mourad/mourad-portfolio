// The creature stills: each slot's first paint, generated from the creatures themselves.
// Never drawn by hand. Spec: docs/design/morad-com/05-creatures-in-cards.md, section 4.
//
// Usage: node scripts/creature-stills.mjs
// Runs the parity harness (packages/creatures/dev), mounts each creature in card mode in a
// 1024 x 240 slot, lets it reach its rest state (the same priming the live card runs), and
// writes its composited canvases, with transparency, at DPR 1 and 2:
//   apps/morad/public/creatures/{labs,studio,robotics}{,@2x}.{avif,webp}
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { launch } from "./review/browser.mjs";

const PORT = 4330;
const OUT = "apps/morad/public/creatures";
const CREATURES = [
  ["octopus", "labs"],
  ["butterfly", "studio"],
  ["spider", "robotics"],
];
mkdirSync(OUT, { recursive: true });

const server = spawn(`pnpm --filter @morad/creatures exec vite --config dev/vite.config.ts --port ${PORT}`, {
  shell: true,
  stdio: "ignore",
});
const base = `http://localhost:${PORT}/`;
for (let i = 0; i < 120; i++) {
  const ok = await fetch(base).then((r) => r.ok).catch(() => false);
  if (ok) break;
  await new Promise((r) => setTimeout(r, 500));
}

const browser = await launch();
try {
  for (const [name, arm] of CREATURES) {
    for (const dpr of [1, 2]) {
      const context = await browser.newContext({ viewport: { width: 1100, height: 500 }, deviceScaleFactor: dpr });
      const page = await context.newPage();
      await page.goto(`${base}?c=${name}&view=card&w=1024`);
      const ok = await page.evaluate(() => window.__harness.ready);
      if (!ok) throw new Error(`${name} did not start`);
      // Asleep: primed to rest, first frame drawn, loop stopped.
      await page.waitForFunction((key) => window.__creatures?.[key]?.stats()?.running === false, `${arm}:card`, { timeout: 20000 });
      const size = await page.evaluate(() => {
        const r = document.getElementById("slot").getBoundingClientRect();
        return [r.width, r.height];
      });
      if (size[0] !== 1024 || size[1] !== 240) throw new Error(`${name}: slot is ${size.join(" x ")}, expected 1024 x 240`);
      const url = await page.evaluate((key) => window.__creatures[key].snapshot(), `${arm}:card`);
      const png = Buffer.from(url.split(",")[1], "base64");
      const suffix = dpr === 2 ? "@2x" : "";
      const img = sharp(png);
      // Quality 45 is indistinguishable from the source at 2x and a third of the bytes: on a phone
      // the first card's still is the largest thing in the first screen, and it shares 4G with the JS.
      const avif = await img.clone().avif({ quality: 45, effort: 9, chromaSubsampling: "4:4:4" }).toBuffer();
      const webp = await img.clone().webp({ quality: 80, alphaQuality: 90, effort: 6, smartSubsample: true }).toBuffer();
      writeFileSync(`${OUT}/${arm}${suffix}.avif`, avif);
      writeFileSync(`${OUT}/${arm}${suffix}.webp`, webp);
      mkdirSync("packages/creatures/dev/.out", { recursive: true });
      writeFileSync(`packages/creatures/dev/.out/still-${arm}${suffix}.png`, png);
      console.log(`${arm}${suffix}: avif ${(avif.length / 1024).toFixed(1)} KB, webp ${(webp.length / 1024).toFixed(1)} KB`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  // pnpm runs vite in a child shell: end the whole tree.
  if (process.platform === "win32") spawn("taskkill", ["/pid", String(server.pid), "/t", "/f"], { stdio: "ignore" });
  else server.kill();
}
