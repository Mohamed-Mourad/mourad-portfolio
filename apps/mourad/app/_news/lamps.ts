/*
  News images switching on like a backlit billboard (docs/design/mourad-com/21-touch-press.md,
  section 6). The real image sits over its engraving and is shown through a mask of tall vertical
  lamps: each comes on at its own moment, some flicker first, then all hold steady.

  Every card's plan (each lamp's place in the order and its flickers) is drawn once, at page load,
  so nothing is generated when the visitor points or touches. One rAF loop runs only while some
  image is switching; a fully lit image carries no mask at all.
*/

/** One lamp roughly every this many CSS px across the image. */
const LAMP_PX = 28;
const MIN_LAMPS = 4;
const MAX_LAMPS = 48;
/** The lamps' start times are spread over this long, in random order. */
const SPREAD = 520;
const JITTER = 30;
/** From dark to steady, once a lamp has done flickering. */
const RAMP = 70;
/** Switching off: everything dims together. */
const OFF_MS = 180;
const FLICKER_CHANCE = 0.45;

type Flicker = { on: number; off: number; level: number };
type Lamp = { key: number; jitter: number; flickers: Flicker[] };
export type Plan = Lamp[];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** A card's plan: called once per card at page load. */
export function makePlan(): Plan {
  return Array.from({ length: MAX_LAMPS }, () => {
    const flickers: Flicker[] = [];
    if (Math.random() < FLICKER_CHANCE) {
      const count = 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) flickers.push({ on: rand(30, 70), off: rand(40, 110), level: rand(0.35, 0.9) });
    }
    return { key: Math.random(), jitter: rand(-JITTER, JITTER), flickers };
  });
}

/** How lit a lamp is, `t` ms after its own start. */
function lampAt(lamp: Lamp, t: number): number {
  if (t < 0) return 0;
  for (const f of lamp.flickers) {
    if (t < f.on) return f.level;
    t -= f.on;
    if (t < f.off) return 0;
    t -= f.off;
  }
  return Math.min(1, t / RAMP);
}

function lampEnd(lamp: Lamp): number {
  let t = RAMP;
  for (const f of lamp.flickers) t += f.on + f.off;
  return t;
}

type Run = {
  img: HTMLImageElement;
  plan: Plan;
  width: number;
  on: boolean;
  /** When the switch happened, and (switching on) when the first lamp may start. */
  at: number;
  startAt: number;
  /** Each lamp's start (ms after startAt) for the current lamp count. */
  starts: number[];
  /** What was lit at the moment of the switch: it dims away over OFF_MS. */
  residual: number[];
  current: number[];
  end: number;
};

const SOLID = "none";
const DARK = "linear-gradient(transparent, transparent)";

function setMask(img: HTMLImageElement, value: string) {
  img.style.maskImage = value;
  img.style.setProperty("-webkit-mask-image", value);
}

/** The mask for these lamp levels: a flat core in each lamp's band, soft between neighbours. */
function maskFor(levels: number[]): string {
  const n = levels.length;
  const stops: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = `rgb(0 0 0 / ${levels[i]!.toFixed(3)})`;
    stops.push(`${a} ${(((i + 0.2) / n) * 100).toFixed(2)}%`, `${a} ${(((i + 0.8) / n) * 100).toFixed(2)}%`);
  }
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export function createLamps(still: () => boolean) {
  const runs = new Map<HTMLImageElement, Run>();
  const moving = new Set<Run>();
  let frame = 0;

  const lampCount = (run: Run) => {
    if (!run.width) run.width = run.img.getBoundingClientRect().width;
    return Math.max(MIN_LAMPS, Math.min(MAX_LAMPS, Math.round(run.width / LAMP_PX)));
  };

  const tick = () => {
    frame = 0;
    const now = performance.now();
    for (const run of moving) {
      const n = run.current.length;
      const fade = Math.max(0, 1 - (now - run.at) / OFF_MS);
      let all = true;
      let none = true;
      for (let i = 0; i < n; i++) {
        const lit = run.on ? lampAt(run.plan[i]!, now - run.startAt - run.starts[i]!) : 0;
        const level = Math.max(lit, (run.residual[i] ?? 0) * fade);
        run.current[i] = level;
        if (level < 1) all = false;
        if (level > 0) none = false;
      }
      if (run.on && all && now >= run.end) {
        setMask(run.img, SOLID);
        moving.delete(run);
      } else if (!run.on && none) {
        setMask(run.img, DARK);
        moving.delete(run);
      } else setMask(run.img, maskFor(run.current));
    }
    if (moving.size) frame = requestAnimationFrame(tick);
  };

  return {
    /** Registers an image with its card's plan, lit or dark, with no animation. */
    add(img: HTMLImageElement, plan: Plan, on: boolean) {
      runs.set(img, { img, plan, width: 0, on, at: 0, startAt: 0, starts: [], residual: [], current: [], end: 0 });
      setMask(img, on ? SOLID : DARK);
    },
    /** The image's width changed (a ResizeObserver): the lamp count follows on the next switch. */
    resize(img: HTMLImageElement, width: number) {
      const run = runs.get(img);
      if (run) run.width = width;
    },
    /** Switches an image on (after `delay` ms) or off. Does nothing if it is already going that way. */
    set(img: HTMLImageElement, on: boolean, delay = 0) {
      const run = runs.get(img);
      if (!run || run.on === on) return;
      run.on = on;
      if (still()) {
        moving.delete(run);
        run.current = [];
        setMask(img, on ? SOLID : DARK);
        return;
      }
      const now = performance.now();
      const n = lampCount(run);
      // What is lit now dims away; a lamp switching back on starts from it.
      const was = moving.has(run) ? run.current : null;
      const solid = !was && !on;
      run.residual = Array.from({ length: n }, (_, i) => (solid ? 1 : (was?.[Math.min(i, was.length - 1)] ?? 0)));
      run.current = run.residual.slice();
      run.at = now;
      if (on) {
        // The order: these lamps ranked by their keys, spread over SPREAD, each nudged by its jitter.
        const lamps = run.plan.slice(0, n);
        const rank = lamps.map((_, i) => i).sort((a, b) => lamps[a]!.key - lamps[b]!.key);
        run.starts = new Array<number>(n);
        rank.forEach((i, r) => {
          run.starts[i] = Math.max(0, (n > 1 ? (r / (n - 1)) * SPREAD : 0) + lamps[i]!.jitter);
        });
        run.startAt = now + delay;
        run.end = run.startAt + Math.max(...lamps.map((l, i) => run.starts[i]! + lampEnd(l)));
      }
      moving.add(run);
      if (!frame) frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
      frame = 0;
      moving.clear();
      for (const img of runs.keys()) {
        img.style.removeProperty("mask-image");
        img.style.removeProperty("-webkit-mask-image");
      }
      runs.clear();
    },
  };
}
