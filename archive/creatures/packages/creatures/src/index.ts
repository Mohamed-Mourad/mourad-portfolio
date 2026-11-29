/*
  @mourad/creatures. One small world per arm, engraved in the striation lines of the MOURAD name,
  each with its creature roaming it. This entry is deliberately tiny: the engine and each
  creature are their own dynamic chunks, fetched only when a card is about to be seen.
  Spec: docs/design/mourad-com/06-creature-worlds.md (and 05 where 06 says it still holds).

    const creature = mountCreature(world, "labs", { mode: "card", host: card, band: slot });
    // From here the engine runs it: roaming at 30 fps while the card is in view, paused off
    // screen, asleep on touch after 20 s without a scroll or touch.
    creature.wake();            // hovered: the pointer over `host` drives it, at full rate
    creature.wakeAtFocus();     // focused: as if the pointer rested at its focus point
    creature.rest();            // left or blurred: back to roaming
    creature.destroy();
*/
import type { Arm, CreatureFactory, Mode } from "./engine/types";

export type { Arm, Mode } from "./engine/types";

export type MountOptions = {
  mode: Mode;
  /** The element whose pointer drives the creature: the card in card mode. Defaults to `el`. */
  host?: HTMLElement;
  /** The band the camera is framed in: the card's creature slot. Defaults to the whole of `el`. */
  band?: HTMLElement;
};

export type CreatureHandle = {
  /** Wakes the creature. With `origin` (canvas CSS px) it behaves as if the pointer rested there. */
  wake(origin?: { x: number; y: number }): void;
  /** Wakes it as if the pointer rested at its focus point (keyboard focus, the touch showing). */
  wakeAtFocus(): void;
  /** The input has gone: back to roaming. */
  rest(): void;
  destroy(): void;
  /** Whether it is awake (hovered, focused or in its touch showing). */
  readonly awake: boolean;
  /** Resolves true once the first frame is on screen, false if it cannot run (the still stays). */
  ready: Promise<boolean>;
};

const CREATURES: Record<Arm, { load: () => Promise<{ default: CreatureFactory }>; accent: string }> = {
  labs: { load: () => import("./octopus/index"), accent: "--labs" },
  studio: { load: () => import("./butterfly/index"), accent: "--studio" },
  robotics: { load: () => import("./spider/index"), accent: "--robotics" },
};

const loadEngine = () => import("./engine/host");

/** Fetches the engine and one creature's chunk ahead of use (the pointer is approaching its card). */
export function preloadCreature(arm: Arm): Promise<unknown> {
  return Promise.all([loadEngine(), CREATURES[arm].load()]).catch(() => undefined);
}

/** Whether this browser can run a creature at all. */
export function canRunCreatures(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

type Live = { awake(): boolean; restNow(): void; stopping(): boolean };
const live = new Set<Live>();

/**
 * The page's motion (06, changed after founder review): one Stop / Play control for every
 * creature. "stopping" while any creature is still on its way to the centre of its card.
 */
export type MotionState = "playing" | "stopping" | "stopped";
let wanted: "playing" | "stopped" = "playing";
const listeners = new Set<(m: MotionState) => void>();
const appliers = new Set<(m: "playing" | "stopped") => void>();

/** The page's motion now. */
export function motionState(): MotionState {
  if (wanted === "playing") return "playing";
  return [...live].some((x) => x.stopping()) ? "stopping" : "stopped";
}
function notify() {
  const m = motionState();
  for (const fn of listeners) fn(m);
}
/** Stops or plays every creature on the page, mounted or not yet. */
export function setMotion(m: "playing" | "stopped") {
  wanted = m;
  for (const apply of appliers) apply(m);
  notify();
}
/** Subscribes to the page's motion; returns the unsubscribe. */
export function onMotionChange(fn: (m: MotionState) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** At most one creature is awake: waking one returns any other to roaming. */
function claim(me: Live) {
  for (const other of live) if (other !== me && other.awake()) other.restNow();
}

export function mountCreature(el: HTMLElement, arm: Arm, options: MountOptions): CreatureHandle {
  type Engine = Awaited<ReturnType<typeof loadEngine>>;
  let specimen: InstanceType<Engine["Specimen"]> | null = null;
  let destroyed = false;
  // Calls made before the chunk arrives are replayed in order once it has.
  type Pending = { kind: "wake"; origin?: { x: number; y: number } } | { kind: "focus" } | { kind: "rest" };
  let pending = null as Pending | null;

  const me: Live = {
    awake: () => specimen?.awake ?? (pending?.kind === "wake" || pending?.kind === "focus"),
    restNow: () => handle.rest(),
    stopping: () => specimen?.motion === "stopping",
  };
  live.add(me);

  let apply: ((m: "playing" | "stopped") => void) | null = null;
  const ready = (async () => {
    try {
      const [engine, creature] = await Promise.all([loadEngine(), CREATURES[arm].load()]);
      if (destroyed) return false;
      const s = new engine.Specimen(el, { mode: options.mode, host: options.host, band: options.band });
      specimen = s;
      if (options.mode === "card") {
        s.watchMotion(() => notify());
        apply = (m) => (m === "stopped" ? s.stopMotion() : s.playMotion());
        appliers.add(apply);
        if (wanted === "stopped") s.stopMotion();
      }
      const ok = await s.start(creature.default, engine.readPalette(el, CREATURES[arm].accent, options.mode), engine.readFonts(el));
      if (!ok || destroyed) return false;
      const p = pending as Pending | null;
      pending = null;
      if (p?.kind === "wake") s.wake(p.origin);
      else if (p?.kind === "focus") s.wake(s.focusPoint());
      return true;
    } catch {
      return false;
    }
  })();

  const handle: CreatureHandle = {
    wake(origin) {
      claim(me);
      if (specimen) specimen.wake(origin);
      else pending = { kind: "wake", origin };
    },
    wakeAtFocus() {
      claim(me);
      if (specimen) specimen.wake(specimen.focusPoint());
      else pending = { kind: "focus" };
    },
    rest() {
      if (specimen) specimen.rest();
      else pending = null;
    },
    destroy() {
      destroyed = true;
      live.delete(me);
      if (apply) appliers.delete(apply);
      specimen?.destroy();
      specimen = null;
    },
    get awake() {
      return me.awake();
    },
    ready,
  };
  if (typeof window !== "undefined") {
    const w = window as unknown as { __creatures?: Record<string, unknown> };
    w.__creatures ??= {};
    w.__creatures[`${arm}:${options.mode}`] = {
      stats: () => specimen?.stats,
      snapshot: () => specimen?.snapshot() ?? null,
      probe: () => specimen?.probe() ?? null,
      force: (f: Parameters<InstanceType<Engine["Specimen"]>["force"]>[0]) => specimen?.force(f),
      textLog: () => specimen?.text?.log ?? null,
      frameLog: () => specimen?.frameLog ?? null,
      bounds: () => (specimen ? { bounds: specimen.lastBounds, pan: specimen.panNow } : null),
      motion: () => specimen?.motion ?? null,
      resetTextLog: () => specimen?.text?.resetLog(),
      handle,
    };
  }
  return handle;
}
