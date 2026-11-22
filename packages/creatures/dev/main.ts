/*
  Parity harness. ?c=butterfly|spider|octopus picks the creature. Shows the port in card mode
  (the app's card: 405 px wide, slot 240 px tall, bled to the card's edges) beside the
  prototype's own page in an iframe, and the port in stage mode. ?view=card shows only the
  port's card (used by scripts/creature-stills.mjs and the parity captures). ?fixed and ?ts
  pass through to both. ?w= sets the card width.
*/
import { mountCreature, type Arm } from "../src/index";

declare const __REPO__: string;

const params = new URLSearchParams(location.search);
const name = (params.get("c") ?? "butterfly") as "butterfly" | "spider" | "octopus";
const arm: Arm = name === "butterfly" ? "studio" : name === "spider" ? "robotics" : "labs";
const view = params.get("view") ?? "all";
const pass = ["fixed", "ts"].filter((k) => params.has(k)).map((k) => (params.get(k) ? `${k}=${params.get(k)}` : k));

const cards = document.getElementById("cards")!;
const stages = document.getElementById("stages")!;

const figure = (parent: HTMLElement, caption: string, child: HTMLElement) => {
  const f = document.createElement("figure");
  const c = document.createElement("figcaption");
  c.textContent = caption;
  f.append(c, child);
  parent.append(f);
};

// The port, in a card.
const card = document.createElement("a");
card.className = "card";
card.href = "#";
card.id = "card";
card.dataset.arm = arm;
if (params.get("w")) card.style.setProperty("--card-w", `${params.get("w")}px`);
card.innerHTML = `<h2>${arm[0]!.toUpperCase()}${arm.slice(1)}</h2>`;
const slot = document.createElement("span");
slot.className = "slot";
slot.id = "slot";
slot.dataset.creatureSlot = arm;
card.append(slot);
figure(cards, `port · card · ${name}`, card);
const handle = mountCreature(slot, arm, { mode: "card", host: card });
// In the harness the card is woken by hovering it, as the app does (without the app's 140 ms hold).
card.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && handle.wake());
card.addEventListener("pointerleave", (e) => e.pointerType !== "touch" && handle.rest());
card.addEventListener("focus", () => handle.wakeAtFocus());
card.addEventListener("blur", () => handle.rest());
(window as unknown as { __harness: unknown }).__harness = { handle, ready: handle.ready };

if (view === "all") {
  // The prototype's page, scrolled to its card.
  const frame = document.createElement("iframe");
  frame.src = `/@fs/${__REPO__}/experiments/creatures/${name}/index.html${pass.length ? `?${pass.join("&")}` : ""}`;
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
