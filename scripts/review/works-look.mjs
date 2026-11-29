import { launch } from "./browser.mjs";
const b = await launch();
for (const [w,h] of [[1440,900],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errs=[]; p.on("console", m => m.type()==="error" && errs.push(m.text())); p.on("pageerror", e=>errs.push(String(e)));
  await p.goto("http://localhost:4310/");
  await p.waitForTimeout(800);
  const list = await p.$eval("#arms", e => e.getAttribute("data-works"));
  await p.evaluate(() => document.querySelector('[data-works-band="studio"]').scrollIntoView({block:"center"}));
  await p.waitForTimeout(5000);
  const st = await p.$$eval("[data-works-band]", es => es.map(e => [e.dataset.worksBand, e.hasAttribute("data-works-live"), e.getAttribute("data-works-failed"), e.clientWidth]));
  console.log(w, "data-works=", list, JSON.stringify(st), errs.slice(0,3));
  await p.screenshot({ path: `${process.env.TEMP}/live-${w}.png` });
}
await b.close();
