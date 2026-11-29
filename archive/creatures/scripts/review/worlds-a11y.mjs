// Gate 7 (prompt 04): the cards' accessible names, read from the browser's accessibility tree
// (not from the code), and whether anything in the world is exposed or focusable.
// Usage: node scripts/review/worlds-a11y.mjs [appUrl]
// Prints each card link's computed name and fails if it differs from the expected one or if
// the world layer exposes any node.
import { launch } from "./browser.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const EXPECTED = {
  labs: "Enter Labs, Open-source work, design and product explorations, hardware experiments. , labs.mourad.com",
  studio: "Enter Studio, Client work: products, AI systems and internal systems. , studio.mourad.com",
  robotics: "Enter Robotics, Construction robotics for interior finishing, after the building skeleton is complete. , robotics.mourad.com",
};
const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(app, { waitUntil: "load" });
await page.evaluate(() => document.getElementById("arms")?.scrollIntoView({ block: "center" }));
await page.waitForTimeout(5000);
const cdp = await page.context().newCDPSession(page);
const { nodes } = await cdp.send("Accessibility.getFullAXTree");
// Chrome puts a space at each <wbr> in the subdomain (markup unchanged since 04): ignore it.
const norm = (s) => s.replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/ \./g, ".").trim();
let bad = 0;
for (const [arm, expected] of Object.entries(EXPECTED)) {
  const link = nodes.find((n) => n.role?.value === "link" && (n.name?.value ?? "").includes(arm === "labs" ? "Labs" : arm === "studio" ? "Studio" : "Robotics") && (n.name?.value ?? "").startsWith("Enter"));
  const name = link?.name?.value ?? "(none)";
  const same = norm(name) === norm(expected);
  if (!same) bad += 1;
  console.log(`${arm}: ${same ? "ok" : "DIFFERS"}  "${name}"`);
}
// Nothing inside a world layer may be in the tree or focusable.
const exposed = await page.evaluate(() =>
  [...document.querySelectorAll("[data-creature-world], [data-creature-slot]")].flatMap((w) => [...w.querySelectorAll("*")].filter((el) => el.tabIndex >= 0 || el.getAttribute("role")).map((el) => el.tagName)),
);
const hidden = await page.evaluate(() => [...document.querySelectorAll("[data-creature-world]")].every((w) => w.closest("[aria-hidden=true]")));
console.log(`world layers aria-hidden: ${hidden}; focusable or roled nodes inside: ${exposed.length}`);
if (!hidden || exposed.length) bad += 1;
// The Stop motion control (prompt 05): a real button, named by its state, before the cards in
// the tab order, operable by Enter and Space, with a visible focus ring.
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem("mourad:motion", "playing"));
  const pg = await ctx.newPage();
  await pg.goto(app, { waitUntil: "load" });
  await pg.waitForTimeout(1500);
  const sess = await ctx.newCDPSession(pg);
  const nameOf = async () => {
    const { nodes: all } = await sess.send("Accessibility.getFullAXTree");
    const btn = all.find((n) => n.role?.value === "button" && /motion|Stopping/.test(n.name?.value ?? ""));
    return btn ? `${btn.role.value} "${btn.name.value}"${btn.properties?.some((p) => p.name === "pressed") ? " (aria-pressed!)" : ""}` : "(none)";
  };
  console.log(`button: ${await nameOf()}`);
  // Tab order: the control comes before the first card.
  const order = [];
  for (let i = 0; i < 16; i++) {
    await pg.keyboard.press("Tab");
    const at = await pg.evaluate(() => {
      const el = document.activeElement;
      return el?.hasAttribute("data-motion") ? "control" : el?.getAttribute("data-arm") ?? el?.tagName;
    });
    order.push(at);
    if (at === "control") break;
  }
  const focusRing = await pg.evaluate(() => getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).outlineWidth);
  await pg.keyboard.press("Tab");
  const next = await pg.evaluate(() => document.activeElement?.getAttribute("data-arm"));
  await pg.keyboard.press("Shift+Tab");
  await pg.keyboard.press("Enter");
  await pg.waitForTimeout(300);
  const afterEnter = await nameOf();
  await pg.waitForFunction(() => document.querySelector("[data-motion]")?.getAttribute("data-motion") === "stopped", null, { timeout: 15000 }).catch(() => undefined);
  const afterStop = await nameOf();
  const stored = await pg.evaluate(() => localStorage.getItem("mourad:motion"));
  await pg.keyboard.press("Space");
  await pg.waitForTimeout(300);
  const afterSpace = await nameOf();
  console.log(`tab order to the control: ${order.join(" → ")}; next after it: ${next}; focus ring: ${focusRing}`);
  console.log(`Enter: ${afterEnter}; then: ${afterStop} (stored ${stored}); Space: ${afterSpace}`);
  const ok = order.at(-1) === "control" && !order.includes("labs") && next === "labs" && /solid/.test(focusRing) && /Stopping|Play motion/.test(afterEnter) && /Play motion/.test(afterStop) && stored === "stopped" && /Stop motion/.test(afterSpace) && !/pressed/.test(afterEnter);
  if (!ok) bad += 1;
  console.log(`control: ${ok ? "ok" : "FAIL"}`);
  await ctx.close();
}

await browser.close();
process.exit(bad ? 1 : 0);
