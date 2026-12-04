/*
  Mounts a Hairline figure into an element (README.md). The figures are written in the
  hairline-create skill's format, so they expect the engine as a global HL and declare themselves
  with a global hairline(); both exist only while a figure's module loads.
*/
import * as iso from "../vendor/hairline/iso";
import * as motion from "../vendor/hairline/motion";
import * as stage from "../vendor/hairline/stage";
import * as styles from "../vendor/hairline/styles";

const HL = { ...iso, ...motion, ...stage, ...styles };

export type FigureName = "relay" | "platforms" | "workshop";
export const FIGURES: readonly FigureName[] = ["relay", "platforms", "workshop"];

type Point = [number, number];
type Handle = { set(value: number): void; destroy(): void };
type Definition = {
  name: string;
  means: string;
  rules: number[];
  range: [number, number, number];
  tour: ReadonlyArray<Point | null> | null;
  mount(els: { stage: HTMLElement; svg: SVGSVGElement; read: { textContent: string | null } }, value: number): Handle;
};

// The figures are scripts in the skill's format, not modules: importing one runs it.
const loaders: Record<FigureName, () => Promise<unknown>> = {
  // @ts-expect-error a script in the hairline-create format; it declares itself through the global hairline()
  relay: () => import("./figures/relay.js"),
  // @ts-expect-error as above
  platforms: () => import("./figures/platforms.js"),
  // @ts-expect-error as above
  workshop: () => import("./figures/workshop.js"),
};
const definitions = new Map<FigureName, Definition>();

async function load(name: FigureName): Promise<Definition> {
  const known = definitions.get(name);
  if (known) return known;
  const g = globalThis as { HL?: unknown; hairline?: (d: Definition) => void };
  let found: Definition | undefined;
  g.HL = HL;
  g.hairline = (d) => {
    found = d;
  };
  try {
    await loaders[name]();
  } finally {
    delete g.HL;
    delete g.hairline;
  }
  if (!found) throw new Error(`@mourad/figures: ${name} did not declare itself`);
  definitions.set(name, found);
  return found;
}

export type MountedFigure = {
  /** What the figure shows, in one sentence: the stage's accessible name. */
  means: string;
  /** Points an unseen pointer at the figure's stop i (Labs 0, Studio 1, Robotics 2). */
  point(i: number): void;
  /** The unseen pointer leaves; the figure returns to rest. */
  leave(): void;
  /** Walks the figure's tour once, as its bench's play button does, and returns to rest. */
  tour(): void;
  destroy(): void;
};

/** Mounts figure `name` into `host`, which becomes its stage. `onRead` hears the read-out ("rest", "studio", …). */
export async function mountFigure(name: FigureName, host: HTMLElement, onRead: (text: string) => void): Promise<MountedFigure> {
  const def = await load(name);
  HL.inject(document);
  host.replaceChildren();
  host.setAttribute("data-hairline", def.name);
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", def.means);
  const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, host);
  let text: string | null = null;
  const read = {
    get textContent() {
      return text;
    },
    set textContent(value: string | null) {
      text = value == null ? "" : String(value);
      onRead(text);
    },
  };
  const handle = def.mount({ stage: host, svg, read }, def.range[1]);
  if (text === null) read.textContent = "rest";

  const stops = (def.tour ?? []).filter((p): p is Point => p !== null);
  const fire = (type: "pointermove" | "pointerleave", p?: Point) => {
    const r = host.getBoundingClientRect();
    const [x, y] = p ?? [0, 0];
    host.dispatchEvent(
      new PointerEvent(type, { pointerType: "mouse", pointerId: 1, bubbles: true, clientX: r.left + (x / 400) * r.width, clientY: r.top + (y / 320) * r.height }),
    );
  };
  let walking: { stop(): void } | null = null;
  return {
    means: def.means,
    point: (i) => {
      const p = stops[i];
      if (p) fire("pointermove", p);
    },
    leave: () => fire("pointerleave"),
    tour: () => {
      walking?.stop();
      walking = HL.tour(host, def.tour ?? HL.LAP, () => {});
    },
    destroy: () => {
      walking?.stop();
      handle.destroy();
      host.replaceChildren();
    },
  };
}

/** Lands every spring and tween at once, as reduced motion does: for the page's Stop motion. */
export const setStill = (still: boolean) => HL.setReducedMotion(still);
