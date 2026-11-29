// The works' first-paint stills: the key beat of each scene, rendered by the real scenes
// (@mourad/works through the harness) in headless Chrome, never by hand. 960 × 240, the widest
// band (stacked cards at 1023 px), so every narrower band is a centre crop of it.
// Three densities per card, each AVIF and WebP, in apps/mourad/public/works/:
//   {arm}-1x      960 × 240,  period 4 px
//   {arm}-2x      1920 × 480, period 3.5 px (dense screens 480 px and wider)
//   {arm}-2x-n    1920 × 480, period 3 px   (dense screens narrower than 480 px)
// Usage: node scripts/works/stills.mjs
import sharp from "sharp";
import { mkdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../review/browser.mjs";
import { startHarness } from "./harness.mjs";

const out = join(dirname(fileURLToPath(import.meta.url)), "../../apps/mourad/public/works");
mkdirSync(out, { recursive: true });
const W = 960;
const KEYS = { labs: 4.6, studio: 4.9, robotics: 4.4 };
const VARIANTS = [
  { name: "1x", dpr: 1, period: 4 },
  { name: "2x", dpr: 2, period: 3.5 },
  { name: "2x-n", dpr: 2, period: 3 },
];

const h = await startHarness(4332);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
for (const [arm, t] of Object.entries(KEYS))
  for (const v of VARIANTS) {
    const url = await page.evaluate((o) => window.render(o), { arm, t, W, dpr: v.dpr, period: v.period });
    const png = Buffer.from(url.split(",")[1], "base64");
    const base = join(out, `${arm}-${v.name}`);
    await sharp(png).avif({ quality: 64, effort: 9, chromaSubsampling: "4:4:4" }).toFile(`${base}.avif`);
    await sharp(png).webp({ quality: 86, effort: 6, smartSubsample: true }).toFile(`${base}.webp`);
    const kb = (f) => (statSync(f).size / 1024).toFixed(1);
    console.log(`${arm}-${v.name}: avif ${kb(`${base}.avif`)} KB, webp ${kb(`${base}.webp`)} KB`);
  }
await browser.close();
h.close();
