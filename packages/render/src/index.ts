/*
  @mourad/render: the engraving renderer. A scene draws its subject into a mask (MaskTarget); the
  lines pass (LinesPass) engraves the mask into vertical hairlines whose width follows tone, in
  the same bars, period and ink as the MOURAD wordmark. A Surface hosts the scene: canvases, DPR,
  visibility, reduced motion, the run and sleep loop, and the page's Stop motion control.
  Framework-free; no scene lives here.
*/
export { fullScreenTriangle, hex, MaskTarget, program, programsReady, type Program } from "./gl";
export { LinesPass, VS_QUAD, type LinesParams, type LinesVariant, type TextCaps } from "./lines";
export * from "./math";
export { Surface, type FrameInput, type Scene, type SceneFactory, type SceneHost, type SurfaceOptions, type SurfaceState, type SurfaceStats } from "./host";
export { parseColor, readFonts, readPalette } from "./tokens";
export type { Circle, Fonts, Palette, Rect, Sample, Size } from "./types";
export * from "./motion";
