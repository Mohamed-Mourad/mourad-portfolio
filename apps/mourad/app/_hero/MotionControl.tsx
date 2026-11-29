"use client";

import { useEffect, useRef, useState } from "react";
import { onMotionChange, setMotion, type MotionState } from "@mourad/render/motion";
import styles from "./Hero.module.css";

/*
  Stop motion / Play motion: the page's one control for motion that starts by itself and lasts
  more than five seconds (WCAG 2.2.2). The state lives in @mourad/render/motion; every live
  surface joins it. Stopping lets each one finish and come to rest, then everything holds;
  pressing again while it is stopping plays at once. Kept through prompt 07 with nothing yet
  joined to it; whether the works need it is decided in docs/design/mourad-com/09-the-works.md.

  The choice is remembered (localStorage mourad:motion) and applied here, at hydration, before any
  surface mounts. With prefers-reduced-motion and no stored choice the page starts stopped.
  The boot script right after it sets the stored or reduced-motion state before first paint, so
  the label is right from the start, and reveals the control (without script nothing moves, so
  there is nothing to stop). A polite status line says when motion has stopped or plays again.
*/

const KEY = "mourad:motion";

/** Runs before first paint, right after the button (the CairoClock pattern). */
export const MOTION_BOOT = `(function(){var b=document.querySelector("[data-motion]");if(!b)return;try{var v=localStorage.getItem("${KEY}");var s=v==="stopped"||(v!=="playing"&&matchMedia("(prefers-reduced-motion: reduce)").matches);if(s){b.setAttribute("data-motion","stopped");b.lastChild.textContent="Play motion"}}catch(e){}b.setAttribute("data-ready","")})()`;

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
  const [said, setSaid] = useState("");
  const asked = useRef(false);

  useEffect(() => {
    const unsubscribe = onMotionChange((m) => {
      setState(m);
      // Announced only after the visitor's own press, once the change has landed.
      if (asked.current && m !== "stopping") setSaid(m === "stopped" ? "Motion stopped." : "Motion playing.");
    });
    const initial = stored() ?? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "stopped" : "playing");
    // The listener above reports the resulting state (playing, stopping or stopped).
    setMotion(initial);
    return unsubscribe;
  }, []);

  const toggle = () => {
    const next = state === "playing" ? "stopped" : "playing";
    remember(next);
    asked.current = true;
    setMotion(next);
  };

  return (
    <>
      {/* The boot script may have set the stored state before hydration: let it stand. */}
      <button type="button" className={styles.motion} data-motion={state} data-ready="" onClick={toggle} suppressHydrationWarning>
        <span className={styles.motionMark} aria-hidden="true" />
        {LABEL[state]}
      </button>
      <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      <span className={styles.srOnly} role="status">
        {said}
      </span>
    </>
  );
}
