/*
  @mourad/works: "the works", the art in each arm card's 240 px foot (docs/design/mourad-com/09-the-works.md).
  Three scripted 2D scenes over one pinhole camera, lit only by the work, engraved by
  @mourad/render's LinesPass. Founder-approved direction: v7 (29 Nov 2026).
*/
export { mountWorks, stemColumns, bezier, worksDebug, type MotionApi, type MountOptions, type WorksHandle } from "./runner";
export { Band2D, Painter, BAND_H, type WorksPalette, type WorksScene, type Entrance } from "./band";
export { SCENES, PHASE, type WorksArm } from "./scenes";
