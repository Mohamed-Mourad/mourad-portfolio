"use client";

import { HeroScene, type HeroSceneProps } from "@mourad/three/HeroScene";
import { WORDMARK_D, WORDMARK_VIEWBOX } from "@mourad/ui/wordmark";

/** Lazy boundary: three, the scene and the wordmark outline all load in this one chunk. */
export function SceneMount(props: Omit<HeroSceneProps, "pathD" | "viewBox">) {
  return <HeroScene {...props} pathD={WORDMARK_D} viewBox={WORDMARK_VIEWBOX} />;
}
