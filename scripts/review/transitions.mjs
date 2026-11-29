// Route transitions (11-footer-and-site-layout.md): moving between mourad.com pages is a client
// navigation run through a view transition, with the masthead named so it holds.
// Usage: node scripts/review/transitions.mjs [baseUrl]
import { launch } from "./browser.mjs";
const base = process.argv[2] ?? "http://localhost:4310";
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  window.__vt = 0;
  const orig = Document.prototype.startViewTransition;
  if (orig) Document.prototype.startViewTransition = function (...a) { window.__vt++; return orig.apply(this, a); };
});
await page.goto(`${base}/about`, { waitUntil: "networkidle" });
await page.evaluate(() => (window.__marker = 1));
let bad = 0;
for (const [label, sel, to] of [["Contact pill", 'header a[href="/contact"]', "/contact"], ["About in the nav", 'header a[href="/about"]', "/about"], ["Privacy in the footer", 'footer a[href="/privacy"]', "/privacy"]]) {
  await page.click(sel);
  await page.waitForURL(`**${to}`);
  await page.waitForTimeout(600);
  const r = await page.evaluate(() => ({ marker: window.__marker, vt: window.__vt, name: getComputedStyle(document.querySelector("header")).viewTransitionName }));
  const ok = r.marker === 1 && r.vt > 0;
  if (!ok) bad++;
  console.log(`${ok ? "pass" : "FAIL"}  ${label} → ${to}: client navigation ${r.marker === 1}, view transitions so far ${r.vt}, masthead named "${r.name}"`);
}
await browser.close();
process.exit(bad ? 1 : 0);
