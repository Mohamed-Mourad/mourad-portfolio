/*
  The text governor (06-creature-worlds.md, section 3). The card's text is printed over the
  world; the creature passes under it and the name's letters may answer. This keeps that a wink:

  - it measures where the text is (the name and each of its letters, the line, the subdomain
    row) relative to the world canvas;
  - each step it takes the creature's footprint (circles, canvas CSS px) and counts cover;
  - it grants at most one text interaction every 20 s, tells the creature to leave the moment a
    limit would be passed, and gives it a ceiling (the band's top) outside a visit;
  - it moves and lights the letters on springs, clamped to 3 px and 4 degrees;
  - it logs what happened, for scripts/review/worlds-text.mjs.

  Every clock here is the simulation's own (the sum of input.dt), so ?fixed captures and the
  measured numbers agree with what a visitor sees.
*/
import type { Circle, Letter, Rect, TextInput, TextLayout } from "./types";

/** Limits, as numbers (06, section 3). */
export const TEXT_LIMITS = {
  /** Largest share of the name's glyph area the creature may cover in any frame. */
  nameCover: 0.15,
  /** Longest continuous time over any text, s. */
  overText: 2.0,
  /** Longest rest on a letter, s. */
  rest: 4.0,
  /** Shortest time between two text interactions, s. */
  cooldown: 20,
  /** Largest letter translation (px) and rotation (degrees). */
  shift: 3,
  turn: 4,
} as const;

/** The governor asks the creature to leave this long before a time limit, so it is out in time. */
const LEAVE_EARLY = 0.6;
/** The longest a whole visit may take, s (approach, rest or scan, and leaving). */
const VISIT_MAX = 8;
/** First interaction no sooner than this into the card's life (s), so the still's state never depends on the text. */
const FIRST_VISIT = 10;
/** Letter springs: back within 600 ms (critically damped enough: ω 14 rad/s, ζ 0.9). */
const OMEGA = 14;
const ZETA = 0.9;
/** Coverage sample spacing, CSS px. */
const GRID = 3;

type LetterState = {
  el: HTMLElement;
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  vr: number;
  lit: number;
  litTarget: number;
  applied: string;
  appliedLit: number;
};

export type TextLog = {
  frames: number;
  coveredFrames: number;
  /** Longest continuous cover of any text, s. */
  longestCover: number;
  /** Largest share of the name's glyph area covered in one frame. */
  maxNameCover: number;
  /** Frames in which the subdomain row was covered (must be 0). */
  hostFrames: number;
  /** Largest letter displacement: px and degrees. */
  maxShift: number;
  maxTurn: number;
  visits: number;
  /** Longest visit, s. */
  longestVisit: number;
  /** Whether the creature covers any text in the latest frame (review scripts). */
  coveredNow: boolean;
};

const freshLog = (): TextLog => ({ frames: 0, coveredFrames: 0, longestCover: 0, maxNameCover: 0, hostFrames: 0, maxShift: 0, maxTurn: 0, visits: 0, longestVisit: 0, coveredNow: false });

export class TextGovernor {
  layout: TextLayout | null = null;
  readonly log: TextLog = freshLog();
  private letters: LetterState[] = [];
  private namePts: Float32Array = new Float32Array(0);
  private textPts: Float32Array = new Float32Array(0);
  private hostPts: Float32Array = new Float32Array(0);
  private clock = 0;
  private lastEnd = FIRST_VISIT - TEXT_LIMITS.cooldown;
  private visitKind: string | null = null;
  private visitStart = 0;
  private coverT = 0;
  private uncoveredT = 0;
  private covered = false;
  private hostHit = false;
  private reduced = false;

  constructor(
    private host: HTMLElement,
    private world: HTMLElement,
  ) {}

  /** Re-measures the text, relative to the world canvas. Call on resize and when fonts load. */
  measure() {
    const base = this.world.getBoundingClientRect();
    const rel = (r: DOMRect): Rect => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
    const name = this.host.querySelector<HTMLElement>("[data-text='name']");
    const line = this.host.querySelector<HTMLElement>("[data-text='line']");
    const hostRow = this.host.querySelector<HTMLElement>("[data-text='host']");
    if (!name || !line || !hostRow) {
      this.layout = null;
      return;
    }
    const spans = [...name.querySelectorAll<HTMLElement>("[data-letter]")];
    // Measure without the letters' own offsets.
    for (const s of spans) s.style.transform = "";
    const letters: Letter[] = spans.map((el, i) => ({ ...rel(el.getBoundingClientRect()), i, char: el.textContent ?? "" }));
    const range = document.createRange();
    range.selectNodeContents(line);
    const lineRects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map(rel);
    this.layout = { name: rel(name.getBoundingClientRect()), letters, line: lineRects.length ? lineRects : [rel(line.getBoundingClientRect())], host: this.contentBox(hostRow, rel) };
    const old = this.letters;
    this.letters = spans.map((el, i) => old[i]?.el === el ? old[i]! : { el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, lit: 0, litTarget: 0, applied: "", appliedLit: -1 });
    for (const l of this.letters) l.applied = "";
    const grid = (rects: Rect[]) => {
      const pts: number[] = [];
      for (const r of rects) for (let y = r.y + GRID / 2; y < r.y + r.h; y += GRID) for (let x = r.x + GRID / 2; x < r.x + r.w; x += GRID) pts.push(x, y);
      return new Float32Array(pts);
    };
    this.namePts = grid(letters);
    this.textPts = grid([...letters, ...this.layout.line]);
    this.hostPts = grid([this.layout.host]);
  }

  /** The box of what an element actually draws (its text and inline boxes), not its full-width block. */
  private contentBox(el: HTMLElement, rel: (r: DOMRect) => Rect): Rect {
    // Text runs only (a flex child stretched across the card is not text), plus small marks like
    // the row's dot.
    const rs: DOMRect[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rs.push(r);
    }
    for (const mark of el.querySelectorAll<HTMLElement>("[aria-hidden='true']")) {
      const r = mark.getBoundingClientRect();
      if (r.width > 0 && r.width < 24 && r.height > 0) rs.push(r);
    }
    if (!rs.length) return rel(el.getBoundingClientRect());
    const x0 = Math.min(...rs.map((r) => r.left));
    const y0 = Math.min(...rs.map((r) => r.top));
    const x1 = Math.max(...rs.map((r) => r.right));
    const y1 = Math.max(...rs.map((r) => r.bottom));
    return rel(new DOMRect(x0, y0, x1 - x0, y1 - y0));
  }

  /**
   * The text boxes in canvas CSS px with their luminance caps (06, section 1): name, line, host.
   * The caps leave headroom for the card's falling light (.card::before), drawn over the world.
   */
  capBoxes(): Array<{ r: Rect; cap: number }> {
    const L = this.layout;
    if (!L) return [];
    const union = (rs: Rect[]): Rect => {
      const x0 = Math.min(...rs.map((r) => r.x));
      const y0 = Math.min(...rs.map((r) => r.y));
      const x1 = Math.max(...rs.map((r) => r.x + r.w));
      const y1 = Math.max(...rs.map((r) => r.y + r.h));
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    };
    return [
      { r: L.name, cap: 0.2 },
      { r: union(L.line), cap: 0.05 },
      { r: L.host, cap: 0.09 },
    ];
  }

  /** The word to the creature for its next step. */
  input(bandTop: number, reduced: boolean): TextInput {
    this.reduced = reduced;
    const visiting = this.visitKind !== null;
    const visitT = visiting ? this.clock - this.visitStart : 0;
    // Continuous cover: a rest on a letter may last 4 s, anything else 2 s. A whole visit (the
    // flight up, the rest, the scan) is over within VISIT_MAX however it goes.
    const cap = this.visitKind === "perch" ? TEXT_LIMITS.rest : TEXT_LIMITS.overText;
    const mustLeave = this.hostHit || (this.covered && this.coverT > cap - LEAVE_EARLY) || (visiting && visitT > VISIT_MAX);
    return {
      layout: this.layout,
      canVisit: !!this.layout && !reduced && !visiting && this.clock - this.lastEnd >= TEXT_LIMITS.cooldown,
      visiting,
      mustLeave,
      ceiling: bandTop,
      beginVisit: (kind) => {
        if (!this.layout || this.reduced || this.visitKind !== null || this.clock - this.lastEnd < TEXT_LIMITS.cooldown) return false;
        this.visitKind = kind;
        this.visitStart = this.clock;
        this.log.visits += 1;
        return true;
      },
      endVisit: () => this.endVisit(),
      nudge: (i, dx, dy, deg) => {
        const l = this.letters[i];
        if (!l || this.reduced) return;
        // An impulse toward the offset; the spring brings it back.
        l.vx += dx * OMEGA;
        l.vy += dy * OMEGA;
        l.vr += deg * OMEGA;
      },
      light: (i, amount) => {
        const l = this.letters[i];
        if (!l || this.reduced) return;
        l.litTarget = Math.max(l.litTarget, Math.min(1, Math.max(0, amount)));
      },
    };
  }

  private endVisit() {
    if (this.visitKind === null) return;
    this.log.longestVisit = Math.max(this.log.longestVisit, this.clock - this.visitStart);
    this.visitKind = null;
    this.lastEnd = this.clock;
  }

  /** After the creature's step: count cover from its footprint and move the letters. */
  frame(dt: number, footprint: Circle[]) {
    this.clock += dt;
    if (!this.layout) return;
    const hit = (pts: Float32Array) => {
      let n = 0;
      if (!footprint.length) return 0;
      let x0 = Infinity;
      let y0 = Infinity;
      let x1 = -Infinity;
      let y1 = -Infinity;
      for (const c of footprint) {
        x0 = Math.min(x0, c.x - c.r);
        y0 = Math.min(y0, c.y - c.r);
        x1 = Math.max(x1, c.x + c.r);
        y1 = Math.max(y1, c.y + c.r);
      }
      for (let k = 0; k < pts.length; k += 2) {
        const x = pts[k]!;
        const y = pts[k + 1]!;
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        for (const c of footprint)
          if ((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) < c.r * c.r) {
            n += 1;
            break;
          }
      }
      return n;
    };
    const nameShare = this.namePts.length ? hit(this.namePts) / (this.namePts.length / 2) : 0;
    const anyText = hit(this.textPts) > 0;
    this.hostHit = hit(this.hostPts) > 0;
    // A perched butterfly sits above its letter: cover is what it hides, not where it is.
    const covered = anyText || this.hostHit;
    if (dt > 0) {
      this.log.frames += 1;
      if (covered) this.log.coveredFrames += 1;
      if (this.hostHit) this.log.hostFrames += 1;
      this.log.maxNameCover = Math.max(this.log.maxNameCover, nameShare);
    }
    if (covered) {
      this.coverT += dt;
      this.uncoveredT = 0;
      this.log.longestCover = Math.max(this.log.longestCover, this.coverT);
    } else {
      this.uncoveredT += dt;
      // A crossing (begun without a visit) counts as the interaction for the cooldown.
      if (this.covered && this.visitKind === null) this.lastEnd = this.clock;
      this.coverT = 0;
    }
    this.covered = covered;
    this.log.coveredNow = covered;
    // A visit that has left the text for a moment is over.
    if (this.visitKind !== null && !covered && this.uncoveredT > 0.4 && this.clock - this.visitStart > 0.5 && this.visitKind !== "perch" && this.visitKind !== "scan") this.endVisit();
    this.springs(dt);
  }

  private springs(dt: number) {
    const n = Math.max(1, Math.ceil((dt * OMEGA) / 0.25));
    const h = dt / n;
    for (const l of this.letters) {
      for (let k = 0; k < n; k++) {
        l.vx += (-OMEGA * OMEGA * l.x - 2 * ZETA * OMEGA * l.vx) * h;
        l.vy += (-OMEGA * OMEGA * l.y - 2 * ZETA * OMEGA * l.vy) * h;
        l.vr += (-OMEGA * OMEGA * l.r - 2 * ZETA * OMEGA * l.vr) * h;
        l.x += l.vx * h;
        l.y += l.vy * h;
        l.r += l.vr * h;
      }
      const d = Math.hypot(l.x, l.y);
      if (d > TEXT_LIMITS.shift) {
        l.x *= TEXT_LIMITS.shift / d;
        l.y *= TEXT_LIMITS.shift / d;
      }
      l.r = Math.max(-TEXT_LIMITS.turn, Math.min(TEXT_LIMITS.turn, l.r));
      if (Math.abs(l.x) < 0.01 && Math.abs(l.vx) < 0.01) l.x = l.vx = 0;
      if (Math.abs(l.y) < 0.01 && Math.abs(l.vy) < 0.01) l.y = l.vy = 0;
      if (Math.abs(l.r) < 0.01 && Math.abs(l.vr) < 0.01) l.r = l.vr = 0;
      this.log.maxShift = Math.max(this.log.maxShift, Math.hypot(l.x, l.y));
      this.log.maxTurn = Math.max(this.log.maxTurn, Math.abs(l.r));
      // Lighting follows its target at 1 − e^(−10t); the target is set again each step it is lit.
      l.lit += (l.litTarget - l.lit) * (1 - Math.exp(-10 * dt));
      if (l.lit < 0.005 && l.litTarget === 0) l.lit = 0;
      l.litTarget = 0;
      const t = l.x || l.y || l.r ? `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) rotate(${l.r.toFixed(2)}deg)` : "";
      if (t !== l.applied) {
        l.el.style.transform = t;
        l.applied = t;
      }
      const lit = Math.round(l.lit * 100) / 100;
      if (lit !== l.appliedLit) {
        if (lit > 0) l.el.style.setProperty("--lit", String(lit));
        else l.el.style.removeProperty("--lit");
        l.appliedLit = lit;
      }
    }
  }

  /** Whether any letter is still moving or lit (the loop must keep drawing them). */
  get busy() {
    return this.letters.some((l) => l.x || l.y || l.r || l.lit > 0);
  }

  /** Reduced motion or teardown: every letter back to rest at once. */
  reset() {
    for (const l of this.letters) {
      l.x = l.y = l.r = l.vx = l.vy = l.vr = l.lit = l.litTarget = 0;
      l.el.style.transform = "";
      l.el.style.removeProperty("--lit");
      l.applied = "";
      l.appliedLit = 0;
    }
  }

  resetLog() {
    Object.assign(this.log, freshLog());
  }
}
