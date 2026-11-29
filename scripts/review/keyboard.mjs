// Review gate: the whole site by keyboard. Tabs through every page and checks each stop: focus is
// visible (:focus-visible and a drawn indicator: outline or ring), the target is at least 44 px
// tall, and it is on screen when focused. Then checks each skip link lands on its target.
// Usage: node scripts/review/keyboard.mjs [baseUrl] [outDir]
import { mkdirSync } from "node:fs";
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const out = process.argv[3] ?? `${process.env.TEMP ?? "."}/keyboard`;
mkdirSync(out, { recursive: true });
const PAGES = ["/", "/about", "/contact", "/privacy", "/this-page-does-not-exist"];
const browser = await launch();
const fails = [];

for (const path of PAGES) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const stops = [];
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");
    const stop = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      // a radio's ring is drawn on its label (the option), so read the indicator there
      const ringEl = el.matches("input[type=radio]") ? el.closest("label") : el;
      const rs = getComputedStyle(ringEl);
      const box = (el.matches("input[type=radio]") ? el.closest("label") : el).getBoundingClientRect();
      // the hit area may be extended by a pseudo-element (the pills)
      const after = getComputedStyle(el, "::after");
      const extra = after.content !== "none" && after.position === "absolute" ? Math.max(0, -parseFloat(after.top) || 0) * 2 : 0;
      return {
        name: (el.getAttribute("aria-label") ?? el.textContent ?? el.getAttribute("name") ?? "").trim().replace(/\s+/g, " ").slice(0, 40),
        tag: el.tagName.toLowerCase(),
        visible: el.matches(":focus-visible"),
        ring: (rs.outlineStyle !== "none" && parseFloat(rs.outlineWidth) > 0) || rs.boxShadow !== "none",
        height: Math.round(box.height + extra),
        onScreen: box.bottom > 0 && box.top < innerHeight,
        hiddenField: el.closest("[aria-hidden=true]") !== null,
      };
    });
    if (!stop) break;
    if (stops.length && stops[0].name === stop.name && stops[0].tag === stop.tag && stops.length > 3) break; // wrapped
    stops.push(stop);
  }
  const bad = stops.filter((s) => !s.visible || !s.ring || s.height < 44 || !s.onScreen || s.hiddenField);
  for (const b of bad) fails.push(`${path}: ${b.tag} "${b.name}" ${JSON.stringify(b)}`);
  console.log(`${bad.length ? "FAIL" : "pass"}  ${path}: ${stops.length} stops${bad.length ? `, ${bad.length} bad` : ""}`);
  for (const b of bad) console.log(`        ${b.tag} "${b.name}" visible=${b.visible} ring=${b.ring} h=${b.height} onScreen=${b.onScreen} inHidden=${b.hiddenField}`);
  // skip links
  for (const [label, target] of [["Skip to the three arms", "arms"], ["Skip to content", "main"], ["Skip to contact", "footer-contact"]]) {
    await page.goto(base + path, { waitUntil: "load" });
    const link = page.locator(`a.skip:has-text("${label}")`);
    if (!(await link.count())) continue;
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    const at = await page.evaluate(() => document.activeElement?.id);
    const ok = at === target;
    if (!ok) fails.push(`${path}: "${label}" landed on ${at}`);
    console.log(`${ok ? "pass" : "FAIL"}  ${path}: "${label}" → #${at}`);
  }
  await page.close();
}
await browser.close();
console.log(fails.length ? `\n${fails.length} keyboard problems` : "\nkeyboard: all pass");
process.exit(fails.length ? 1 : 0);
