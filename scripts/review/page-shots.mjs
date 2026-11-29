// Full-page screenshots of a path at 1440 and 390, motion stopped (the reveals in place), for review.
// Usage: node scripts/review/page-shots.mjs [path] [outPrefix] [baseUrl]
import { launch } from "./browser.mjs";
const path = process.argv[2] ?? "/";
const prefix = process.argv[3] ?? `${process.env.TEMP ?? "."}/page`;
const base = process.argv[4] ?? "http://localhost:4310";
const browser = await launch();
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(() => localStorage.setItem("mourad:motion", "stopped"));
  const res = await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${prefix}-${w}.png`, fullPage: true });
  console.log(`${path} ${w}: HTTP ${res.status()}, height ${await page.evaluate(() => document.body.scrollHeight)}${errors.length ? ` errors: ${errors.slice(0, 3).join(" | ")}` : ""}`);
  await page.close();
}
await browser.close();
