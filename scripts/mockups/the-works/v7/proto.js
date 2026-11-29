// The works v7 prototype runner: the three scenes drawn in 2D (Canvas 2D → mask → @mourad/render's
// LinesPass, plus a crisp layer for hairlines and glyphs). Dev only, injected into the running app by
// ../preview.mjs; never part of the app. No cursor interaction: each card plays its scripted loop.
//   A scene loops while its card is at least 20% in view; it pauses off screen and in a hidden tab.
//   The three are offset in phase. Cards not hovered draw at 30 fps.
//   Scenes are laid out from the band's centre at a fixed 240 px height, so a resize only changes
//   how much of each side shows (fit height, crop width); every frame reads the band's live width.
//   Stop motion (the page's control): each scene eases to its key beat (0.8 s) and stops.
//   Reduced motion: the key beat only, drawn once (and again on resize).
// Keys: M reduced motion · P stop/play (the same as the page's control).
import { Band2D } from "./band2d.js";
import { studio } from "./studio.js";
import { labs } from "./labs.js";
import { robotics } from "./robotics.js";

const SCENES = { labs, studio, robotics };
const PHASE = { labs: 0, studio: 3.3, robotics: 6.6 };
const easeOut = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const q = new URLSearchParams(location.search);
const opts = { reduced: matchMedia("(prefers-reduced-motion: reduce)").matches || q.has("reduced"), stopped: false, virtual: q.has("virtual") };
const cards = new Map();

const wrapDelta = (a, b, L) => {
  let d = (((b - a) % L) + L) % L;
  if (d > L / 2) d -= L;
  return d;
};

async function mount() {
  for (const card of document.querySelectorAll("#arms a[data-arm]")) {
    const arm = card.dataset.arm;
    const host = card.querySelector("[data-works-band]");
    card.style.setProperty("--band-h", "240px");
    host.style.position = "relative";
    host.style.overflow = "hidden";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;left:0;top:0;display:block;pointer-events:none";
    host.append(canvas);
    const band = new Band2D(canvas, arm, { dpr: Math.min(2, devicePixelRatio || 1) });
    await band.ready();
    const c = { arm, card, host, band, scene: SCENES[arm], t: PHASE[arm], visible: false, hover: false, acc: 0, settle: null, drawn: false, w: 0 };
    cards.set(arm, c);
    card.addEventListener("pointerenter", () => (c.hover = true));
    card.addEventListener("pointerleave", () => (c.hover = false));
    new IntersectionObserver((es) => es.forEach((e) => (c.visible = e.isIntersecting)), { threshold: 0.2 }).observe(host);
    new ResizeObserver(() => (c.drawn = false)).observe(host);
  }
}

function draw(c, t) {
  c.band.draw(c.scene, t, c.host.clientWidth);
}

function step(dt, force = false) {
  for (const c of cards.values()) {
    const L = c.scene.loop;
    if (opts.reduced) {
      if (!c.drawn || force) draw(c, c.scene.key);
      c.drawn = true;
      continue;
    }
    if (!(c.visible || opts.virtual) || (document.hidden && !opts.virtual)) continue;
    if (opts.stopped) {
      if (!c.settle) c.settle = { from: c.t, d: wrapDelta(c.t, c.scene.key, L), k: 0 };
      if (c.settle.k >= 1 && c.drawn && !force) continue;
      c.settle.k = Math.min(1, c.settle.k + dt / 0.8);
      c.t = c.settle.from + c.settle.d * easeOut(c.settle.k);
      draw(c, ((c.t % L) + L) % L);
      c.drawn = true;
      continue;
    }
    c.settle = null;
    c.t += dt;
    c.acc += dt;
    if (!c.hover && !force && c.drawn && c.acc < 1 / 30 - 1e-4) continue;
    c.acc = 0;
    draw(c, ((c.t % L) + L) % L);
    c.drawn = true;
  }
}

function loop() {
  let last = performance.now();
  const tick = (ts) => {
    const dt = Math.min(0.1, Math.max(0, (ts - last) / 1000));
    last = ts;
    if (!opts.virtual) step(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function followMotionControl() {
  const b = document.querySelector("[data-motion]");
  if (!b) return;
  const sync = () => {
    const s = b.getAttribute("data-motion");
    opts.stopped = s === "stopped" || s === "stopping";
  };
  new MutationObserver(sync).observe(b, { attributes: true, attributeFilter: ["data-motion"] });
  sync();
}

addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "m") {
    opts.reduced = !opts.reduced;
    for (const c of cards.values()) c.drawn = false;
  } else if (k === "p") opts.stopped = !opts.stopped;
});

window.__works = {
  opts,
  step,
  reset({ zero = false } = {}) {
    for (const c of cards.values()) {
      c.t = zero ? 0 : PHASE[c.arm];
      c.settle = null;
      c.drawn = false;
    }
  },
  set(o) {
    Object.assign(opts, o);
    for (const c of cards.values()) c.drawn = false;
  },
  times: () => Object.fromEntries([...cards.values()].map((c) => [c.arm, { t: c.t, loop: c.scene.loop, key: c.scene.key }])),
};

// After hydration: touching the cards earlier makes React discard the server HTML (error 418).
if (document.readyState !== "complete") await new Promise((r) => addEventListener("load", r, { once: true }));
await new Promise((r) => setTimeout(r, 900));
await mount();
followMotionControl();
loop();
window.__worksReady = true;
