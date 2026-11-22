"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Hero.module.css";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Written into the page before first paint, so the first frame already shows the real time. */
export const CLOCK_BOOT = `(function(){try{var t=document.getElementById("cairo-time");t.textContent=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Cairo",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date())}catch(e){}})()`;

/** The live local time in Cairo. Real, never a placeholder. */
export function CairoClock() {
  const [time, setTime] = useState("");
  const [pulse, setPulse] = useState(0);
  const first = useRef(true);

  useEffect(() => {
    let timer: number;
    const tick = () => {
      setTime(format.format(new Date()));
      // The dot pulses once when the minute changes, never on the first reading.
      if (first.current) first.current = false;
      else setPulse((n) => n + 1);
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    tick();
    const onVisible = () => {
      if (document.visibilityState === "visible") setTime(format.format(new Date()));
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return (
    <p className={styles.clock}>
      <span key={pulse} className={pulse > 0 ? `${styles.clockDot} ${styles.clockPulse}` : styles.clockDot} aria-hidden="true" />
      <span>
        <span className={styles.srOnly}>Local time in </span>
        <span translate="no">Cairo</span>
      </span>
      <time id="cairo-time" dateTime={time || undefined} suppressHydrationWarning>
        {time}
      </time>
    </p>
  );
}
