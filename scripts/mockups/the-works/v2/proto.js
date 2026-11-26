// The works v2 prototype runner (prompt 08). Dev only, injected into the running app by
// ../preview.mjs; never part of the app. One grammar for all three cards:
//   no cursor: the work builds once when the card comes into view (≤ 5 s), the person performs one
//     demonstration through the same hand controller, then holds a calm pose;
//   cursor over the card: the person turns, and their hand goes to the cursor (100 ms lag);
//   leave: the arm lowers and the work settles in under 1.2 s;
//   reduced motion: the finished state; hover cuts to the "hand at the cursor" pose;
//   touch: the build plays once, then holds.
// Keys: R replay · M reduced motion · T touch · V Robotics with/without the person · S silhouette test.
import { programsReady, clamp } from "./render/index.js";
import { Band, DEG, camera, BAND_H } from "./kit.js";
import { Figure } from "./figure.js";
import { labs } from "./labs.js";
import { studio } from "./studio.js";
import { robotics } from "./robotics.js";

const q = new URLSearchParams(location.search);
const opts = {
  variant: q.get("robotics") === "solo" ? "solo" : "person",
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches || q.has("reduced"),
  touch: q.has("touch"),
  silhouette: 0,
  virtual: q.has("virtual"),
};
const cards = new Map();
const stats = { ms: [], frames: 0 };
let now = 0;

function makeScene(c) {
  const f = { labs, studio, robotics }[c.arm];
  return f(c.band, { variant: opts.variant });
}

/** The demonstration cursor at build time t (band px), or null. */
function demoAt(demo, t) {
  if (!demo?.length || t < demo[0][0] || t >= demo[demo.length - 1][0]) return null;
  for (let i = 0; i + 1 < demo.length; i++) {
    const [ta, a] = demo[i], [tb, b] = demo[i + 1];
    if (t >= ta && t < tb) {
      if (!a) return null;
      if (!b) return a;
      const k = (t - ta) / (tb - ta);
      const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e];
    }
  }
  return null;
}

const POSES = [
  [["rest", null], ["reach", [52, 138]], ["point (out of reach)", [230, 150]]],
  [["lean and step", [100, 128]], ["reach low", [46, 98]], ["turned, other side", [-60, 132]]],
];

async function mount() {
  for (const card of document.querySelectorAll("#arms a[data-arm]")) {
    const arm = card.dataset.arm;
    const band = new Band(card, arm);
    await programsReady(band.gl);
    const c = { arm, card, band, pointer: null, start: null };
    c.scene = makeScene(c);
    cards.set(arm, c);
    card.addEventListener("pointermove", (e) => {
      if (opts.touch || e.pointerType !== "mouse" || opts.virtual) return;
      const r = band.band.getBoundingClientRect();
      c.pointer = [e.clientX - r.left, e.clientY - r.top];
    });
    card.addEventListener("pointerleave", () => {
      if (!opts.virtual) c.pointer = null;
    });
    // Builds once, the first time half the band is in view (60% on touch).
    new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting && c.start === null && !opts.virtual) c.start = now;
      },
      { threshold: opts.touch ? 0.6 : 0.5 },
    ).observe(band.band);
  }
  await document.fonts.ready;
}

function step(dt) {
  now += dt;
  const t0 = performance.now();
  for (const c of cards.values()) {
    if (opts.silhouette) {
      drawSilhouette(c);
      continue;
    }
    const t = opts.reduced ? 99 : c.start === null ? 0 : now - c.start;
    const hover = opts.touch ? null : c.pointer;
    const demo = !opts.reduced && !hover ? demoAt(c.scene.demo, t) : null;
    c.scene.update(dt, { t, pointer: hover ?? demo, reduced: opts.reduced, demoOnly: !hover && !!demo });
    c.band.draw(c.scene.frame());
  }
  stats.ms.push(performance.now() - t0);
  if (stats.ms.length > 4000) stats.ms.shift();
  stats.frames++;
}

function drawSilhouette(c) {
  const set = POSES[opts.silhouette - 1];
  const i = ["labs", "studio", "robotics"].indexOf(c.arm);
  const [name, rel] = set[i];
  if (!c.sil) {
    const home = -60;
    c.sil = new Figure(c.band, { home, z: 0, lane: [home - 4, home + 44], restYaw: 62 * DEG });
    c.silHome = home;
  }
  const f = c.sil;
  const target = rel ? [c.silHome + rel[0], rel[1], 14] : null;
  for (let k = 0; k < 90; k++) f.update(1 / 60, { target, reduced: false });
  const scene = camera(c.band.W, BAND_H);
  c.band.draw({ vp: scene.vp, eye: scene.eye, draws: f.draws({}), labels: [{ text: name, x: 12, y: 24, align: "left" }] });
}

function rebuild() {
  for (const c of cards.values()) {
    c.scene = makeScene(c);
    c.sil = null;
  }
}

function loop() {
  let last = performance.now();
  const tick = (ts) => {
    const dt = clamp((ts - last) / 1000, 0, 0.05);
    last = ts;
    if (!opts.virtual) step(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function panel() {
  const p = document.createElement("div");
  p.id = "works-dev";
  p.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99;font:400 11px/1.5 var(--mono);color:var(--ink-soft);background:var(--bg-1);border:1px solid var(--line, #333);padding:8px 10px;pointer-events:none";
  const render = () =>
    (p.textContent = `works v2 prototype (dev) · R replay · M reduced ${opts.reduced ? "on" : "off"} · T touch ${opts.touch ? "on" : "off"} · V robotics: ${opts.variant === "person" ? "with person" : "robot only"} · S silhouette ${opts.silhouette || "off"}`);
  render();
  if (!opts.virtual) document.body.append(p);
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "r") replay();
    else if (k === "m") opts.reduced = !opts.reduced;
    else if (k === "t") opts.touch = !opts.touch;
    else if (k === "v") {
      opts.variant = opts.variant === "person" ? "solo" : "person";
      cards.get("robotics").scene = makeScene(cards.get("robotics"));
      cards.get("robotics").start = now;
    } else if (k === "s") opts.silhouette = (opts.silhouette + 1) % 3;
    else return;
    render();
  });
}

function replay() {
  rebuild();
  for (const c of cards.values()) c.start = now;
}

// The fake cursor, for captures (screenshots don't include the system pointer).
let cursorEl = null;
function cursor(x, y) {
  if (!cursorEl) {
    cursorEl = document.createElement("div");
    cursorEl.style.cssText = "position:fixed;z-index:100;pointer-events:none;width:16px;height:24px;left:0;top:0";
    cursorEl.innerHTML = `<svg width="16" height="24" viewBox="0 0 16 24"><path d="M1 1 L1 19 L5.5 14.5 L8.5 22 L11.5 20.8 L8.6 13.6 L14.6 13.6 Z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
    document.body.append(cursorEl);
  }
  cursorEl.style.display = x === null ? "none" : "block";
  if (x !== null) cursorEl.style.transform = `translate(${x}px, ${y}px)`;
}

window.__works = {
  opts,
  stats,
  step,
  replay,
  rebuild,
  /** Virtual-clock captures: set a card's pointer in band px (null = away) and show the fake cursor there. */
  pointer(arm, p) {
    for (const c of cards.values()) c.pointer = null;
    if (!arm || !p) return cursor(null);
    const c = cards.get(arm);
    c.pointer = p;
    const r = c.band.band.getBoundingClientRect();
    cursor(r.left + p[0], r.top + p[1]);
  },
  bandRect: (arm) => {
    const r = cards.get(arm).band.band.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  },
  set(o) {
    const variantChanged = o.variant && o.variant !== opts.variant;
    Object.assign(opts, o);
    if (variantChanged) rebuild();
  },
};

// After hydration: touching the cards earlier makes React discard the server HTML (error 418).
if (document.readyState !== "complete") await new Promise((r) => addEventListener("load", r, { once: true }));
await new Promise((r) => setTimeout(r, 900));
await mount();
panel();
loop();
window.__worksReady = true;
