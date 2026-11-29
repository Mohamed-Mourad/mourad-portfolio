// The works band never covers a card's text (09-the-works.md, section 2): at 1440, 1280, 1024, 768,
// 390 and 360 px, at 100% and 200% text size, each band's top is at least 8 px below its card's
// subdomain row, and no card's text overflows its card. Then forced colours: the bands hide, the
// text remains. Usage: node scripts/review/bandtop.mjs [baseUrl]
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const browser = await launch();
let bad = 0;
for (const w of [1440, 1280, 1024, 768, 390, 360])
  for (const zoom of [100, 200]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 } });
    await page.addInitScript(() => localStorage.setItem("mourad:motion", "stopped"));
    await page.goto(base, { waitUntil: "load" });
    await page.evaluate((z) => (document.documentElement.style.fontSize = `${z}%`), zoom);
    await page.waitForTimeout(400);
    const rows = await page.$$eval("a[data-arm]", (cards) =>
      cards.map((c) => {
        const meta = c.querySelector("[data-text=host]").getBoundingClientRect();
        const band = c.querySelector("[data-works-band]").getBoundingClientRect();
        const texts = [...c.querySelectorAll("[data-text]")].map((t) => t.getBoundingClientRect());
        const cb = c.getBoundingClientRect();
        const overflow = texts.some((t) => t.right > cb.right + 0.5 || t.left < cb.left - 0.5);
        return { arm: c.dataset.arm, gap: Math.round(band.top - meta.bottom), overflow };
      }),
    );
    const fails = rows.filter((r) => r.gap < 8 || r.overflow);
    if (fails.length) bad++;
    console.log(`${fails.length ? "FAIL" : "pass"}  ${w}px, ${zoom}% text: ${rows.map((r) => `${r.arm} gap ${r.gap}${r.overflow ? " OVERFLOW" : ""}`).join(", ")}`);
    await page.close();
  }
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, forcedColors: "active" });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => ({
    bands: [...document.querySelectorAll("[data-works-band]")].map((b) => getComputedStyle(b).display),
    names: [...document.querySelectorAll("a[data-arm] [data-text=name]")].map((n) => n.getBoundingClientRect().height > 0),
  }));
  const ok = r.bands.every((d) => d === "none") && r.names.every(Boolean);
  if (!ok) bad++;
  console.log(`${ok ? "pass" : "FAIL"}  forced colours: bands ${r.bands.join(",")}; card names shown ${r.names.join(",")}`);
  await context.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
