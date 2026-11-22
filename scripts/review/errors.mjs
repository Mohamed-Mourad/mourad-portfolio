// Loads the page, moves the pointer, and prints any console or page errors.
// Usage: node scripts/review/errors.mjs <url>   (run it against the dev server too: StrictMode re-mounts catch cleanup bugs)
import { chromium, firefox } from "@playwright/test";
const url = process.argv[2];
const which = process.argv[3] ?? "chrome";
const b = which === "firefox" ? await firefox.launch() : await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on("console", (m) => { if (m.type() === "error") console.log("[console.error]", m.text().slice(0, 600)); });
p.on("pageerror", (e) => console.log("[pageerror]", e.message, (e.stack ?? "").split("\n").slice(0, 14).join("\n")));
await p.goto(url, { waitUntil: "load" });
await p.waitForTimeout(4500);
await p.mouse.move(300, 800);
await p.waitForTimeout(800);
console.log("live:", await p.evaluate(() => document.getElementById("hero")?.getAttribute("data-live")));
await b.close();
