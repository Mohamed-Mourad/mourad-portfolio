"use client";

import { useEffect, useState } from "react";
import { onMotionChange, setMotion, type MotionState } from "@morad/creatures";
import styles from "./Hero.module.css";

/*
  Stop motion / Play motion: the page's one control for motion that starts by itself and lasts
  more than five seconds (WCAG 2.2.2). Spec: docs/design/morad-com/06-creature-worlds.md, changed
  after founder review. Stopping sends each creature to the centre of its card by its own
  locomotion, then everything stops; pressing again while it is stopping plays at once.

  The choice is remembered (localStorage morad:motion) and applied here, at hydration, before any
  creature mounts. With prefers-reduced-motion and no stored choice the page starts stopped.
  Server-rendered as "Stop motion" so it exists, in the tab order before the cards, without script.
*/

const KEY = "morad:motion";

const LABEL: Record<MotionState, string> = {
  playing: "Stop motion",
  stopping: "Stopping…",
  stopped: "Play motion",
};

function stored(): "playing" | "stopped" | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === "stopped" || v === "playing" ? v : null;
  } catch {
    return null;
  }
}

function remember(v: "playing" | "stopped") {
  try {
    window.localStorage.setItem(KEY, v);
  } catch {
    /* private mode: the choice holds for this page */
  }
}

export function MotionControl() {
  const [state, setState] = useState<MotionState>("playing");

  useEffect(() => {
    const unsubscribe = onMotionChange(setState);
    const initial = stored() ?? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "stopped" : "playing");
    // The listener above reports the resulting state (playing, stopping or stopped).
    setMotion(initial);
    return unsubscribe;
  }, []);

  const toggle = () => {
    const next = state === "playing" ? "stopped" : "playing";
    remember(next);
    setMotion(next);
  };

  return (
    <button type="button" className={styles.motion} data-motion={state} onClick={toggle}>
      <span className={styles.motionMark} aria-hidden="true" />
      {LABEL[state]}
    </button>
  );
}
