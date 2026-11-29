/*
  The page's motion state: the one Stop motion / Play motion control for motion that starts by
  itself and lasts more than five seconds (WCAG 2.2.2). Framework-free and tiny: the control
  imports this module alone (`@mourad/render/motion`), so it never pulls a renderer into the
  first load.

  "stopping" is reported while any registered participant is still finishing its motion on the
  way to rest; the participant calls `motionChanged()` when that changes.
*/

export type MotionState = "playing" | "stopping" | "stopped";
export type MotionWish = "playing" | "stopped";

/** Something on the page that moves by itself and obeys the control. */
export type MotionParticipant = {
  /** Called with the page's wish: stop (finish, then hold) or play. */
  apply(wish: MotionWish): void;
  /** True while it is still on its way to rest after a stop. */
  stopping(): boolean;
};

let wanted: MotionWish = "playing";
const participants = new Set<MotionParticipant>();
const listeners = new Set<(m: MotionState) => void>();

/** The page's motion now. */
export function motionState(): MotionState {
  if (wanted === "playing") return "playing";
  for (const p of participants) if (p.stopping()) return "stopping";
  return "stopped";
}

/** What the visitor asked for last (without the "stopping" transition). */
export function motionWish(): MotionWish {
  return wanted;
}

/** Tells every listener the current state. Participants call it when their stopping() changes. */
export function motionChanged(): void {
  const m = motionState();
  for (const fn of listeners) fn(m);
}

/** Stops or plays everything on the page, registered now or later. */
export function setMotion(wish: MotionWish): void {
  wanted = wish;
  for (const p of participants) p.apply(wish);
  motionChanged();
}

/** Subscribes to the page's motion; returns the unsubscribe. */
export function onMotionChange(fn: (m: MotionState) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Registers a participant; it is told the current wish at once. Returns the unregister. */
export function joinMotion(p: MotionParticipant): () => void {
  participants.add(p);
  p.apply(wanted);
  return () => {
    participants.delete(p);
    motionChanged();
  };
}
