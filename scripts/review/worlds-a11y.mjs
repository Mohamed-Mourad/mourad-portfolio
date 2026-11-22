// Gate 7 (prompt 04): the cards' accessible names, read from the browser's accessibility tree
// (not from the code), and whether anything in the world is exposed or focusable.
// Usage: node scripts/review/worlds-a11y.mjs [appUrl]
// Prints each card link's computed name and fails if it differs from the expected one or if
// the world layer exposes any node.
import { launch } from "./browser.mjs";

const app = process.argv[2] ?? "http://localhost:4310/";
const EXPECTED = {
  labs: "Enter Labs, Open-source work, design and product explorations, hardware experiments. , labs.morad.com",
  studio: "Enter Studio, Client work: products, AI systems and internal systems. , studio.morad.com",
  robotics: "Enter Robotics, Construction robotics for interior finishing, after the building skeleton is complete. , robotics.morad.com",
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
await browser.close();
process.exit(bad ? 1 : 0);
