// The works v5 prototype runner (prompt 11; from v4's). ?solid: the silhouette test (each pose as a
// plain solid white silhouette, alone, at card size). Dev only, injected into the running app by
// ../preview.mjs; never part of the app. Each card plays a scripted scene: no cursor interaction.
//   A scene loops while its card is at least 20% in view; it pauses off screen and in a hidden tab
//   and resumes where it was. The three are offset in phase. Cards not hovered draw at 30 fps.
//   The first time a card comes into view, the light falls from the letters and engraves it in.
//   Stop motion (the page's control): each scene settles to its key beat (0.8 s) and stops.
//   Reduced motion: the key beat only, drawn once.
// Pose mode (?poses, key O): each figure plays a 6 s loop of its gesture with the props at the
// key beat, for the founder to approve the line figure before the scenes are redone.
// Keys: M reduced motion · P stop/play (the same as the page's control) · O pose mode.
import { programsReady, clamp } from "./render/index.js";
import { Band, seg, easeOut } from "./kit.js";
import { labs } from "./labs.js";
import { studio } from "./studio.js";
import { robotics } from "./robotics.js";
import { LOOK } from "./figsil.js";

const q = new URLSearchParams(location.search);
const opts = {
  reduced: matchMedia("(prefers-reduced-motion: reduce)").matches || q.has("reduced"),
  virtual: q.has("virtual"),
  poses: q.has("poses") || q.has("solid"),
  solid: q.has("solid"),
  stopped: false,
};
const PHASE = { labs: 0, studio: 4.4, robotics: 10.1 }; // Robotics' 4.2 s beat lands about 2 s off Studio's 4.0 s
const cards = new Map();
const stats = { ms: [], frames: 0 };

function makeScene(c) {
  return { labs, studio, robotics }[c.arm](c.band);
}

async function mount() {
  for (const card of document.querySelectorAll("#arms a[data-arm]")) {
    const arm = card.dataset.arm;
    const band = new Band(card, arm);
    await programsReady(band.gl);
    const c = { arm, card, band, t: PHASE[arm], visible: false, entered: null, hover: false, acc: 0, settle: null, drawn: false };
    c.scene = makeScene(c);
    cards.set(arm, c);
    card.addEventListener("pointerenter", () => (c.hover = true));
    card.addEventListener("pointerleave", () => (c.hover = false));
    new IntersectionObserver(
      (es) => {
        for (const e of es) c.visible = e.isIntersecting;
      },
      { threshold: 0.2 },
    ).observe(band.band);
  }
  await document.fonts.ready;
}

/** Signed shortest way round the loop from a to b. */
const wrapDelta = (a, b, L) => {
  let d = (((b - a) % L) + L) % L;
  if (d > L / 2) d -= L;
  return d;
};

function draw(c, t, entranceAge) {
  const L = c.scene.loop;
  const lt = ((t % L) + L) % L;
  let reveal = null, columns = null;
  if (entranceAge !== null && entranceAge < 1.9) {
    const front = easeOut(seg(entranceAge, 0, 0.6));
    reveal = entranceAge < 1.4 ? { x: c.band.W * 0.2, r: easeOut(seg(entranceAge, 0.4, 1.4)) * c.band.W, front: front * 240 } : null;
    columns = { front, alpha: 1 - seg(entranceAge, 1.2, 1.8) };
    if (reveal) reveal.x = c.band.nearestStem(c.band.W * 0.3);
  }
  const pose = opts.poses ? ((((t - (c.t0 ?? 0)) % 6) + 6) % 6) : null;
  const fr = c.scene.frame(lt, { reveal, columns, pose });
  LOOK.solid = LOOK.alone = opts.solid;
  if (opts.solid) Object.assign(fr, { draws: [], labels: [], columns: null });
  c.band.draw(fr);
  stats.draws = (stats.draws ?? 0) + 1;
}

/** One step of every card. dt in seconds; `force` draws even if nothing changed (captures). */
function step(dt, force = false) {
  const t0 = performance.now();
  for (const c of cards.values()) {
    const L = c.scene.loop;
    if (opts.reduced) {
      if (!c.drawn || force) draw(c, c.scene.key, null);
      c.drawn = true;
      continue;
    }
    if (!(c.visible || opts.virtual) || (document.hidden && !opts.virtual)) continue; // paused, resumes where it was
    if (c.entered === null) c.entered = 0;
    if (opts.stopped) {
      if (!c.settle) c.settle = { from: c.t, d: wrapDelta(c.t, c.scene.key, L), k: 0 };
      if (c.settle.k >= 1 && !force && c.drawn) continue; // at rest: no more frames
      c.settle.k = Math.min(1, c.settle.k + dt / 0.8);
      c.t = c.settle.from + c.settle.d * easeOut(c.settle.k);
      draw(c, c.t, null);
      c.drawn = true;
      continue;
    }
    if (c.settle) {
      c.settle = null; // play again from the key beat
    }
    c.entered += dt;
    if (c.entered > 1.4) c.t += dt; // the entrance engraves the first frame in, then the loop runs
    // Cards not hovered draw at 30 fps (time still advances at the real rate).
    c.acc += dt;
    if (!c.hover && !force && c.acc < 1 / 30 - 1e-4) continue;
    c.acc = 0;
    draw(c, c.t, c.entered);
    c.drawn = true;
  }
  stats.ms.push(performance.now() - t0);
  if (stats.ms.length > 6000) stats.ms.shift();
  stats.frames++;
}

function loop() {
  let last = performance.now();
  const tick = (ts) => {
    const dt = clamp((ts - last) / 1000, 0, 0.1);
    last = ts;
    if (!opts.virtual) step(dt);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** The page's Stop motion control: the app's button flips data-motion; the prototype follows it. */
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

function panel() {
  const p = document.createElement("div");
  p.id = "works-dev";
  p.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99;font:400 11px/1.5 var(--mono);color:var(--ink-soft);background:var(--bg-1);border:1px solid var(--line, #333);padding:8px 10px;pointer-events:none";
  const render = () => (p.textContent = `works v5 prototype (dev) · stencil figure · M reduced ${opts.reduced ? "on" : "off"} · P motion ${opts.stopped ? "stopped" : "playing"} · O pose loops ${opts.poses ? "on" : "off"}`);
  render();
  if (!opts.virtual) document.body.append(p);
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (k === "m") {
      opts.reduced = !opts.reduced;
      for (const c of cards.values()) c.drawn = false;
    } else if (k === "p") opts.stopped = !opts.stopped;
    else if (k === "o") opts.poses = !opts.poses;
    else return;
    render();
  });
}

window.__works = {
  opts,
  stats,
  step,
  /** Captures: every card from the start of its loop (its phase), past the entrance. */
  reset({ entrance = false, zero = false } = {}) {
    for (const c of cards.values()) {
      c.t = zero ? 0 : PHASE[c.arm];
      c.t0 = c.t;
      c.entered = entrance ? 0 : 99;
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
panel();
loop();
window.__worksReady = true;
