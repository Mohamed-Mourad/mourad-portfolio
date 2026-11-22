/*
  @morad/creatures. One living specimen per arm, engraved in the striation lines of the MORAD
  name. This entry is deliberately tiny: the engine and each creature are their own dynamic
  chunks, fetched only when a card is approached, focused or (touch) first seen.
  Spec: docs/design/morad-com/05-creatures-in-cards.md.

    const creature = mountCreature(slot, "labs", { mode: "card", host: card });
    creature.wake();            // hovered: the pointer over `host` drives it
    creature.wake(origin);      // focused: as if the pointer rested at `origin` (slot CSS px)
    creature.rest();            // left: it settles, then its loop stops
    creature.destroy();
*/
import type { Arm, CreatureFactory, Mode } from "./engine/types";

export type { Arm, Mode } from "./engine/types";

export type MountOptions = {
  mode: Mode;
  /** The element whose pointer drives the creature: the card in card mode. Defaults to `el`. */
  host?: HTMLElement;
};

export type CreatureHandle = {
  /** Wakes the creature. With `origin` (slot CSS px) it behaves as if the pointer rested there. */
  wake(origin?: { x: number; y: number }): void;
  /** Wakes it as if the pointer rested at its focus point (keyboard focus, the touch showing). */
  wakeAtFocus(): void;
  /** Lets it settle to rest; its loop then stops and its last frame stays. */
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

type Live = { awake(): boolean; restNow(): void; throttle(on: boolean): void };
const live = new Set<Live>();

/** At most one creature is awake. A settling one draws at 30 fps while another is awake. */
function claim(me: Live) {
  for (const other of live) {
    if (other === me) continue;
    if (other.awake()) other.restNow();
    other.throttle(true);
  }
  me.throttle(false);
}
function release() {
  if (![...live].some((x) => x.awake())) for (const x of live) x.throttle(false);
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
    throttle: (on) => specimen?.setThrottle(on),
  };
  live.add(me);

  const ready = (async () => {
    try {
      const [engine, creature] = await Promise.all([loadEngine(), CREATURES[arm].load()]);
      if (destroyed) return false;
      const s = new engine.Specimen(el, { mode: options.mode, host: options.host });
      specimen = s;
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
      release();
    },
    destroy() {
      destroyed = true;
      live.delete(me);
      specimen?.destroy();
      specimen = null;
      release();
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
      handle,
    };
  }
  return handle;
}
