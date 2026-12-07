"use client";

import { useEffect, useRef } from "react";
import { HOLD_MS } from "@mourad/ui/press";
import { watchPin } from "../_site/pin-scroll";
import { createLamps, makePlan, type Plan } from "./lamps";
import { watchRowTags } from "./row-tag";
import { watchBentoZoom } from "./bento-zoom";
import { watchSafeTriangle } from "./safe-triangle";

/**
 * News's one island (16-home-v2.md, section 4.1). The board is server-rendered with the newest
 * item previewed. This moves the preview (data-on on the row, its bento and its ruler stem) to the
 * row being pointed at or focused, and keeps it there until another row is chosen, so the preview
 * never flickers back as the pointer crosses the gaps. It renders nothing. (The arm filter was
 * removed on 5 Dec 2026: each row names its arm.)
 *
 * It also switches the real images on like a backlit billboard (lamps.ts; 21-touch-press.md,
 * section 6): the preview's tiles when the bento comes up, a row's image while a finger holds it.
 *
 * And it scrolls the board (22-scroll-pins.md, section 2): while the section is pinned, each scroll
 * step previews the next item. On phones the rows stack into one project at a time: the current
 * row's image switches on, and the others' details wait off to its left and right (data-side).
 */
export function NewsControls({ board }: { board: string }) {
  const active = useRef(0);

  useEffect(() => {
    const root = document.getElementById(board);
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const html = document.documentElement;
    const still = () => reduce.matches || html.getAttribute("data-page-motion") !== "playing";
    const phone = window.matchMedia("(max-width: 699.98px)");
    let pinned = false;

    /*
      Every image that develops, with its card's plan, drawn here, at page load: nothing is
      generated when the visitor points or touches.
    */
    const lamps = createLamps(still);
    const plans = new Map<string, Plan>();
    type Entry = { img: HTMLImageElement; bento: HTMLElement | null; row: HTMLElement | null; delay: number };
    const entries: Entry[] = [];
    for (const img of root.querySelectorAll<HTMLImageElement>("[data-develop] > img:last-child")) {
      const card = img.closest<HTMLElement>("[data-i]");
      const i = card?.dataset.i;
      if (!card || i === undefined) continue;
      let plan = plans.get(i);
      if (!plan) plans.set(i, (plan = makePlan()));
      const bento = card.tagName === "FIGURE" ? card : null;
      const row = card.tagName === "LI" ? card : null;
      // A preview tile starts where its image used to start developing: after the tiles before it.
      const k = Number(img.closest<HTMLElement>("[data-kind]")?.style.getPropertyValue("--k") || 0);
      const entry: Entry = { img, bento, row, delay: bento ? k * 50 + 320 : 0 };
      entries.push(entry);
      lamps.add(img, plan, lit(entry));
    }
    function lit(e: Entry) {
      if (e.bento) return e.bento.hasAttribute("data-on");
      if (!e.row) return false;
      // Pinned on a phone, the current project's image is lit; otherwise only a held row's.
      return e.row.hasAttribute("data-pressed") || (pinned && phone.matches && e.row.hasAttribute("data-on"));
    }
    const sync = () => {
      for (const e of entries) lamps.set(e.img, lit(e), e.delay);
    };
    const sizes = new ResizeObserver((list) => {
      for (const r of list) if (r.target instanceof HTMLImageElement) lamps.resize(r.target, r.contentRect.width);
    });
    for (const e of entries) sizes.observe(e.img);
    // From here the mask shows and hides the real images; before, CSS developed them by opacity.
    root.setAttribute("data-lamps", "");

    const rows = Array.from(root.querySelectorAll<HTMLElement>("li[data-i]"));
    /** Rows before the current one wait to its left, later ones to its right (the phone carousel). */
    const side = (i: number) => {
      for (const row of rows) {
        const k = Number(row.dataset.i);
        if (k === i) row.removeAttribute("data-side");
        else row.dataset.side = k < i ? "before" : "after";
      }
    };
    const show = (i: number) => {
      if (i === active.current) return;
      active.current = i;
      for (const el of root.querySelectorAll<HTMLElement>("[data-i]")) el.toggleAttribute("data-on", Number(el.dataset.i) === i);
      side(i);
      sync();
    };
    side(active.current);
    const pick = (e: Event) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
      if (row && root.contains(row)) show(Number(row.dataset.i));
    };
    root.addEventListener("focusin", pick);
    // The pointer picks a row, except one it crosses on its way to the preview (25-safe-triangle.md).
    const stopTriangle = watchSafeTriangle(
      root,
      () => root.querySelector<HTMLElement>("li[data-i][data-on]"),
      () => root.querySelector<HTMLElement>("figure[data-on]")?.getBoundingClientRect() ?? null,
      (row) => show(Number(row.dataset.i)),
    );
    // The tag at each row's right end, on hover or focus (23-row-tag.md).
    const stopTags = watchRowTags(root, still);
    // The pointed image in the preview grows in place (24-bento-zoom.md).
    const previews = root.querySelector<HTMLElement>("[data-previews]");
    const stopZoom = previews ? watchBentoZoom(previews, still) : () => {};

    const track = root.closest<HTMLElement>("[data-pin-track]");
    const pin = track
      ? watchPin(
          track,
          (k) => show(k),
          (on) => {
            pinned = on;
            sync();
          },
        )
      : null;
    phone.addEventListener("change", sync);

    /*
      Touch (21-touch-press.md, section 5), as on the hero cards: a finger held on a row, swipes
      included, switches its image on until the finger lifts. Touch events, because a scroll never
      cancels them. The mouse never fires them.
    */
    let held: HTMLElement | null = null;
    let holdTimer = 0;
    const release = () => {
      window.clearTimeout(holdTimer);
      holdTimer = 0;
      if (!held) return;
      held.removeAttribute("data-pressed");
      held = null;
      sync();
    };
    const onTouchStart = (e: TouchEvent) => {
      release();
      if (e.touches.length !== 1) return;
      const row = (e.target as HTMLElement).closest<HTMLElement>("li[data-i]");
      if (!row || !root.contains(row)) return;
      holdTimer = window.setTimeout(() => {
        holdTimer = 0;
        held = row;
        row.setAttribute("data-pressed", "");
        sync();
      }, HOLD_MS);
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) release();
    };
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchend", release, { passive: true });
    root.addEventListener("touchcancel", release, { passive: true });
    window.addEventListener("pageshow", onPageShow);
    return () => {
      release();
      stopTags();
      stopZoom();
      pin?.destroy();
      phone.removeEventListener("change", sync);
      sizes.disconnect();
      lamps.stop();
      root.removeAttribute("data-lamps");
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchend", release);
      root.removeEventListener("touchcancel", release);
      window.removeEventListener("pageshow", onPageShow);
      stopTriangle();
      root.removeEventListener("focusin", pick);
    };
  }, [board]);

  return null;
}
