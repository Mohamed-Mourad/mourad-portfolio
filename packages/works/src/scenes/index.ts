/* The three scenes, by arm, and where each loop starts, so no two key beats land together. */
import type { WorksScene } from "../band";
import { labs } from "./labs";
import { robotics } from "./robotics";
import { studio } from "./studio";

export type WorksArm = "labs" | "studio" | "robotics";
export const SCENES: Record<WorksArm, WorksScene> = { labs, studio, robotics };
export const PHASE: Record<WorksArm, number> = { labs: 0, studio: 3.3, robotics: 6.6 };
export { labs, studio, robotics };
