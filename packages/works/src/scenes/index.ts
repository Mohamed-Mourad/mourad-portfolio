/*
  The scenes, by arm, and where each loop starts, so no two key beats land together. Robotics is
  part of Labs since 4 Dec 2026: its scene (./robotics) is kept, but no card plays it.
*/
import type { WorksScene } from "../band";
import { labs } from "./labs";
import { studio } from "./studio";

export type WorksArm = "labs" | "studio";
export const SCENES: Record<WorksArm, WorksScene> = { labs, studio };
export const PHASE: Record<WorksArm, number> = { labs: 0, studio: 5 };
export { labs, studio };
