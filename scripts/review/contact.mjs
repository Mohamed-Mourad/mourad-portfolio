// Review gate for /contact (13-contact.md), against the production server (no Resend key there, so
// a valid send ends in the error state, which is itself a state to check).
//   - with JavaScript: empty submit shows inline errors, aria-invalid + aria-describedby, focus on the first
//   - the route's fields appear only for that route (CSS), Book a call hidden without the env link
//   - a valid Studio submission goes through the server action (error state here: no key)
//   - the honeypot: filled, it reports success and sends nothing
//   - without JavaScript: the form posts and the page answers (errors, then the send)
//   - the route handler answers JSON with the right status
// Usage: node scripts/review/contact.mjs [baseUrl]
import { launch } from "./browser.mjs";

const base = process.argv[2] ?? "http://localhost:4310";
const browser = await launch();
const fails = [];
const check = (name, ok, detail = "") => {
  if (!ok) fails.push(name);
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`);
};

const fill = async (page, route) => {
  await page.check(`input[name="route"][value="${route}"]`, { force: true });
  await page.fill("#name", "Test Person");
  await page.fill("#email", "test@example.com");
  await page.fill("#message", "This is a review-script message.");
};

// with JavaScript
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/contact`, { waitUntil: "networkidle" });
  const visible = async (sel) => page.$eval(sel, (e) => getComputedStyle(e).display !== "none");
  check("route fields hidden before a route is chosen", !(await visible('[data-for="studio"]')) && !(await visible('[data-for="robotics"]')));
  await page.click('button[type="submit"]');
  await page.waitForTimeout(300);
  const errs = await page.$$eval("[id$='-error']", (es) => es.map((e) => e.id));
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("name"));
  const described = await page.$eval("#name", (e) => [e.getAttribute("aria-invalid"), e.getAttribute("aria-describedby")]);
  check("empty submit: inline errors", errs.includes("route-error") && errs.includes("name-error") && errs.includes("message-error"), errs.join(", "));
  check("empty submit: focus on the first error (the route)", focused === "route", `focused ${focused}`);
  check("errors linked: aria-invalid and aria-describedby", described[0] === "true" && described[1] === "name-error");
  await fill(page, "studio");
  check("Studio route shows project, timeline, budget", await visible('[data-for="studio"]'));
  check("Book a call hidden without NEXT_PUBLIC_CALCOM_STUDIO", (await page.$$("a:has-text('Book a call')")).length === 0);
  await page.click('button[type="submit"]');
  await page.waitForTimeout(300);
  const act = await page.evaluate(() => [document.activeElement?.id, document.activeElement?.tagName, [...document.querySelectorAll("[id$='-error']")].map((e) => e.id).join(" ")]);
  check("Studio requires the project line", act[0] === "project", JSON.stringify(act));
  await page.fill("#project", "A review-script project");
  await page.waitForTimeout(3100); // past the minimum time to submit
  await page.click('button[type="submit"]');
  await page.waitForSelector("[role=alert]:not(:empty), [role=status]", { timeout: 10000 });
  const alert = await page.$eval("[role=alert]", (e) => e.textContent).catch(() => "");
  check("valid send reaches the server (no key here: the error state with the direct email)", /didn.t send/.test(alert) && /@/.test(alert), alert);
  await page.close();
}

// the honeypot
{
  const page = await browser.newPage();
  await page.goto(`${base}/contact`, { waitUntil: "networkidle" });
  await fill(page, "labs");
  await page.evaluate(() => (document.querySelector("#website").value = "http://spam.example"));
  await page.waitForTimeout(3100);
  await page.click('button[type="submit"]');
  await page.waitForSelector("[role=status]", { timeout: 10000 });
  const said = await page.$eval("[role=status]", (e) => e.textContent);
  check("honeypot filled: success shown, nothing sent", /Your message is with Labs/.test(said), said);
  await page.close();
}

// without JavaScript
{
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(`${base}/contact`);
  await page.click('button[type="submit"]');
  await page.waitForLoadState("load");
  const errs = await page.$$eval("[id$='-error']", (es) => es.length);
  check("no JavaScript: the form posts and the page shows errors", errs >= 3, `${errs} errors`);
  await page.check('input[name="route"][value="general"]');
  await page.fill("#name", "Test Person");
  await page.fill("#email", "test@example.com");
  await page.fill("#message", "No-JS review message.");
  await page.click('button[type="submit"]');
  await page.waitForLoadState("load");
  const text = await page.textContent("main");
  check("no JavaScript: a valid post reaches the server", /didn.t send|Your message is with/.test(text ?? ""));
  await ctx.close();
}

// the route handler
{
  const fd = new FormData();
  for (const [k, v] of Object.entries({ route: "general", name: "", email: "x", message: "" })) fd.set(k, v);
  const r = await fetch(`${base}/api/contact`, { method: "POST", body: fd });
  const j = await r.json();
  check("route handler: invalid → 422 with field errors", r.status === 422 && j.status === "invalid" && j.errors.name, `${r.status}`);
}

await browser.close();
console.log(fails.length ? `\n${fails.length} failed` : "\nall contact checks pass");
process.exit(fails.length ? 1 : 0);
