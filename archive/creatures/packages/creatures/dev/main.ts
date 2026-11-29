/*
  Parity harness, development only. ?c=butterfly|spider|octopus picks the creature. Shows the
  port in card mode (an app-like card: the world fills it under the text, the band is its bottom
  240 px) beside the world prototype's own page in an iframe, and the port in stage mode.
  ?view=card shows only the port's card (scripts/creature-stills.mjs and the review scripts).
  ?fixed, ?ts and ?warm pass through to both (the octopus's ?lamp, ?threat and ?home too).
  ?w= and ?h= set the card's width and height. ?set=1 opens the first prototypes (history).
*/
import { mountCreature, type Arm } from "../src/index";

declare const __REPO__: string;

const params = new URLSearchParams(location.search);
const name = (params.get("c") ?? "butterfly") as "butterfly" | "spider" | "octopus";
const arm: Arm = name === "butterfly" ? "studio" : name === "spider" ? "robotics" : "labs";
const view = params.get("view") ?? "all";
const pass = ["fixed", "ts", "warm", "lamp", "threat", "home"].filter((k) => params.has(k)).map((k) => (params.get(k) ? `${k}=${params.get(k)}` : k));
const LINES: Record<Arm, string> = {
  labs: "Open-source work, design and product explorations, hardware experiments.",
  studio: "Client work: products, AI systems and internal systems.",
  robotics: "Construction robotics for interior finishing, after the building skeleton is complete.",
};

const cards = document.getElementById("cards")!;
const stages = document.getElementById("stages")!;

const figure = (parent: HTMLElement, caption: string, child: HTMLElement) => {
  const f = document.createElement("figure");
  const c = document.createElement("figcaption");
  c.textContent = caption;
  f.append(c, child);
  parent.append(f);
};

// The port, in a card shaped like the app's (ArmCard.tsx).
const title = `${arm[0]!.toUpperCase()}${arm.slice(1)}`;
const card = document.createElement("a");
card.className = "card";
card.href = "#";
card.id = "card";
card.dataset.arm = arm;
card.style.setProperty("--accent", `var(--${arm})`);
if (params.get("w")) card.style.setProperty("--card-w", `${params.get("w")}px`);
if (params.get("h")) card.style.setProperty("--card-h", `${params.get("h")}px`);
card.innerHTML =
  `<span class="name" data-text="name"><span class="sr">Enter ${title}, </span>` +
  [...title].map((ch) => `<span aria-hidden="true" data-letter>${ch}</span>`).join("") +
  `</span><span class="line" data-text="line">${LINES[arm]}</span>` +
  `<span class="host" data-text="host">● ${arm}.mourad.com ↗</span><span class="spacer"></span>`;
const slot = document.createElement("span");
slot.className = "slot";
slot.id = "slot";
slot.dataset.creatureSlot = arm;
slot.setAttribute("aria-hidden", "true");
const world = document.createElement("span");
world.className = "world";
world.id = "world";
world.setAttribute("aria-hidden", "true");
card.append(slot, world);
figure(cards, `port · card · ${name}`, card);
const handle = mountCreature(world, arm, { mode: "card", host: card, band: slot });
// In the harness the card is woken by hovering it, as the app does (without the app's 140 ms hold).
card.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && handle.wake());
card.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && handle.rest());
card.addEventListener("focus", () => handle.wakeAtFocus());
card.addEventListener("blur", () => handle.rest());
(window as unknown as { __harness: unknown }).__harness = { handle, ready: handle.ready };

if (view === "all") {
  // The prototype's page, scrolled to its card.
  const set = params.get("set") === "1" ? "" : "worlds/";
  const frame = document.createElement("iframe");
  frame.src = `/@fs/${__REPO__}/experiments/creatures/${set}${name}/index.html${pass.length ? `?${pass.join("&")}` : ""}`;
  frame.width = "640";
  frame.height = "420";
  frame.addEventListener("load", () => {
    const doc = frame.contentDocument;
    if (!doc) return;
    const style = doc.createElement("style");
    style.textContent = ".stage{display:none} .wrap{padding:0} header{display:none} .notes{display:none} .row{grid-template-columns:1fr;margin:0} .card{width:405px} .slot{height:240px;min-height:240px}";
    doc.head.append(style);
  });
  figure(cards, `prototype · card · ${name}`, frame);

  const stage = document.createElement("div");
  stage.className = "stage";
  figure(stages, `port · stage · ${name}`, stage);
  mountCreature(stage, arm, { mode: "stage" });
}
