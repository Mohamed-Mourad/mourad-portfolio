"use client";

import { useEffect, useRef, useState } from "react";
import styles from "../_site/clock.module.css";

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});


/** The live local time in Cairo. Real, never a placeholder. */
export function CairoClock({ id = "cairo-time" }: { id?: string }) {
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
      <span key={pulse} className={pulse > 0 ? `${styles.dot} ${styles.pulse}` : styles.dot} aria-hidden="true" />
      <span>
        <span className="sr-only">Local time in </span>
        <span translate="no">Cairo</span>
      </span>
      <time id={id} dateTime={time || undefined} suppressHydrationWarning>
        {time}
      </time>
    </p>
  );
}
