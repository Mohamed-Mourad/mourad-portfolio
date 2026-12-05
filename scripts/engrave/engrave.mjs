// The News engravings (16-home-v2.md, section 3): every News image, engraved in the bars of light,
// is the still a tile shows at rest before it develops into the real image. Rendered by the real
// lines pass (@mourad/render, "ground" variant, weight mode, the wordmark's bar width) through the
// works harness in headless Chrome, never by hand.
//
// The tone mask is each pixel's distance from the image's dominant luminance (its median), not its
// brightness: a white app screen would otherwise engrave as one full rectangle of bars ("don't box
// the light", DESIGN.md). Measured this way, the ground of any screenshot, light or dark, falls
// dark, and its structure (text, controls, photos) is what carries light.
//
// Writes <name>.engraved.webp and <name>.engraved.avif next to each source image, at the source's
// size. The News images are 2x captures, so the period is the 2x one (3.5 px, a 7 px spacing).
// Usage: node scripts/engrave/engrave.mjs [folder]   (default apps/mourad/public/news; re-run after
// adding or replacing an image)
import sharp from "sharp";
import { readdirSync, statSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../review/browser.mjs";
import { startHarness } from "../works/harness.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const root = process.argv[2] ?? join(here, "../../apps/mourad/public/news");
const PERIOD = 3.5; // the bar period at 2x (scripts/works/stills.mjs)
const DPR = 2;
const BG = "#121212"; // --bg-1, a tile's ground
const PAPER = "#f4f4f1"; // --paper, the ink of the bars

/** Every source image under the folder (not the engravings themselves). */
function sources(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...sources(p));
    else if (/\.(png|jpe?g|webp|avif)$/i.test(f) && !f.includes(".engraved.")) out.push(p);
  }
  return out;
}

/** The mask, top row first as WebGL reads it (bottom-up): r tone, g weight 0.5, b no accent, a full coverage. */
async function mask(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const lum = new Float32Array(w * h);
  const hist = new Uint32Array(256);
  for (let i = 0; i < w * h; i++) {
    const L = (0.2126 * data[i * 3] + 0.7152 * data[i * 3 + 1] + 0.0722 * data[i * 3 + 2]) / 255;
    lum[i] = L;
    hist[Math.min(255, Math.round(L * 255))]++;
  }
  let acc = 0;
  let med = 0;
  for (; med < 256; med++) if ((acc += hist[med]) >= (w * h) / 2) break;
  const ground = med / 255;
  const span = Math.max(ground, 1 - ground);
  const m = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const t = Math.min(1, Math.abs(lum[y * w + x] - ground) / span);
      const o = ((h - 1 - y) * w + x) * 4;
      m[o] = Math.round(Math.pow(t, 0.8) * 255);
      m[o + 1] = 128;
      m[o + 2] = 0;
      m[o + 3] = 255;
    }
  return { w, h, b64: m.toString("base64") };
}

const files = sources(root);
if (!files.length) {
  console.log(`engrave: no images under ${root}`);
  process.exit(0);
}
const h = await startHarness(4334);
const browser = await launch();
const page = await browser.newPage();
await page.goto(h.url);
await page.waitForFunction(() => window.ready);
for (const file of files) {
  const mk = await mask(file);
  const url = await page.evaluate(
    async ({ w, h, b64, spacing, bg, paper }) => {
      const R = await import("/render/index.js");
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
      const target = new R.MaskTarget(gl);
      target.ensure(w, h);
      const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      gl.bindTexture(gl.TEXTURE_2D, target.tex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
      const pass = new R.LinesPass(gl, "ground");
      const ink = R.hex(paper);
      pass.draw(target, canvas, {
        spacing,
        bloom: 0.18,
        bloomLod: 3,
        origin: Math.round(w / 2),
        maxWidth: 0.25,
        weight: true,
        ink,
        bg: R.hex(bg),
        ramp: new Float32Array([...ink, ...ink, ...ink, ...ink, ...ink]),
      });
      const out = canvas.toDataURL("image/png");
      pass.dispose();
      target.dispose();
      return out;
    },
    { ...mk, spacing: Math.max(2, Math.round(PERIOD * DPR)), bg: BG, paper: PAPER },
  );
  const png = Buffer.from(url.split(",")[1], "base64");
  // The engraving is opaque over the tile's ground where the mask has coverage (everywhere).
  const flat = sharp(png).flatten({ background: BG });
  const base = file.slice(0, -extname(file).length) + ".engraved";
  await flat.clone().webp({ quality: 82, effort: 6 }).toFile(`${base}.webp`);
  await flat.clone().avif({ quality: 60, effort: 9, chromaSubsampling: "4:4:4" }).toFile(`${base}.avif`);
  const kb = (f) => (statSync(f).size / 1024).toFixed(1);
  console.log(`${base.slice(root.length + 1)}: ${mk.w}×${mk.h}, webp ${kb(`${base}.webp`)} KB, avif ${kb(`${base}.avif`)} KB`);
}
await browser.close();
h.close();
