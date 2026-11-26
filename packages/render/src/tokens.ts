/*
  Colours and font families read from the design tokens on (or inherited by) an element, so a
  canvas always matches the CSS around it.
*/
import type { Vec3 } from "./math";
import type { Fonts, Palette } from "./types";

/** Parses "#rrggbb", "rgb()" or "rgba()" (with alpha above 0) into 0–1 RGB; else the fallback. */
export function parseColor(value: string, fallback: Vec3): Vec3 {
  const v = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return [1, 3, 5].map((i) => parseInt(v.substring(i, i + 2), 16) / 255) as Vec3;
  const m = v.match(/rgba?\(([^)]+)\)/);
  if (m?.[1]) {
    const [r = 0, g = 0, b = 0, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (a > 0) return [r / 255, g / 255, b / 255];
  }
  return fallback;
}

const rgb = (c: readonly number[]) => c.map((x) => Math.round(x * 255)).join(",");

/** The palette for a canvas: --ink, the given accent token, and the given ground token. */
export function readPalette(el: HTMLElement, accentVar: string, groundVar = "--bg-1"): Palette {
  const css = getComputedStyle(el);
  const ink = parseColor(css.getPropertyValue("--ink"), [0.925, 0.922, 0.902]);
  const accent = parseColor(css.getPropertyValue(accentVar), [1, 1, 1]);
  const ground = parseColor(css.getPropertyValue(groundVar), [0.071, 0.071, 0.071]);
  return { ink, accent, ground, inkRgb: rgb(ink), accentRgb: rgb(accent), groundRgb: rgb(ground) };
}

/** The app's self-hosted families, from --serif and --mono (never a font CDN). */
export function readFonts(el: HTMLElement): Fonts {
  const css = getComputedStyle(el);
  return {
    serif: css.getPropertyValue("--serif").trim() || "Georgia, serif",
    mono: css.getPropertyValue("--mono").trim() || "ui-monospace, monospace",
  };
}
