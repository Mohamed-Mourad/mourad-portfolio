// Cross-engine check: Chromium (Chrome), Firefox and WebKit (Safari's engine) at 1440 and as a phone.
// Every page loads with no page errors; on the home page each works band is either live (WebGL2
// pass working) or failed back to its visible still, never blank; the contact form shows its errors.
// Usage: node scripts/review/browsers.mjs [baseUrl]
import { chromium, firefox, webkit } from "@playwright/test";

const base = process.argv[2] ?? "http://localhost:4310";
let bad = 0;
for (const [name, engine] of [["chromium", chromium], ["firefox", firefox], ["webkit", webkit]]) {
  const browser = await engine.launch();
  for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport: vp, ...(name !== "firefox" && vp.width < 500 ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 160)));
    for (const path of ["/", "/about", "/contact", "/privacy"]) {
      await page.goto(base + path, { waitUntil: "load" });
      await page.waitForTimeout(1200);
    }
    await page.goto(base, { waitUntil: "load" });
    await page.waitForTimeout(2500);
    for (const a of ["labs", "studio", "robotics"]) {
      await page.evaluate((x) => document.querySelector(`[data-works-band="${x}"]`).scrollIntoView({ block: "center" }), a);
      await page.waitForTimeout(2500);
    }
    const bands = await page.$$eval("[data-works-band]", (es) =>
      es.map((e) => {
        const img = e.querySelector("img");
        const still = img && img.complete && img.naturalWidth > 0 && getComputedStyle(e.querySelector("picture")).visibility === "visible";
        return `${e.dataset.worksBand}:${e.hasAttribute("data-works-live") ? "live" : e.hasAttribute("data-works-failed") ? (still ? "still" : "BLANK(failed)") : still ? "still" : "BLANK"}`;
      }),
    );
    await page.goto(`${base}/contact`, { waitUntil: "networkidle" });
    await page.click('button[type="submit"]');
    await page.waitForTimeout(400);
    const formErrors = await page.$$eval("[id$='-error']", (e) => e.length);
    const ok = errors.length === 0 && bands.every((b) => !b.includes("BLANK")) && formErrors >= 3;
    if (!ok) bad++;
    console.log(`${ok ? "pass" : "FAIL"}  ${name} ${vp.width}: bands ${bands.join(" ")}; form errors ${formErrors}${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
    await context.close();
  }
  await browser.close();
}
process.exit(bad ? 1 : 0);
