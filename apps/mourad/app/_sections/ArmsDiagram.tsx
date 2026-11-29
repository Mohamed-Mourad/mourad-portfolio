import type { CSSProperties } from "react";
import site from "../_site/site.module.css";
import styles from "./diagram.module.css";

/*
  How the arms connect: a triangle in a 720 × 300 box, scaled uniformly so every edge stays at
  45° (the line-language rule, 09-the-works.md section 3). Labs at the top centre, Studio bottom
  left, Robotics bottom right. Labels, dots and captions are HTML placed over the SVG by
  percentage, so text keeps its size at any width while the lines scale.
  Spec: docs/design/mourad-com/10-home-below-the-cards.md, section 2.
*/
const VB = { w: 720, h: 300 };
type P = readonly [number, number];
const NODES = {
  labs: { name: "Labs", at: [360, 22] as P },
  studio: { name: "Studio", at: [110, 272] as P },
  robotics: { name: "Robotics", at: [610, 272] as P },
} as const;

type Edge = { from: P; to: P; caption: string; side: "left" | "right"; cap: P; delay: number };
const EDGES: Edge[] = [
  // Labs → Studio and Labs → Robotics: explorations feed (light 0–700 ms)
  // the Labs–Studio pair sits either side of the line between their dots, 18 units off it, so both meet their nodes
  { from: [364, 44], to: [133, 275], caption: "explorations feed", side: "right", cap: [262, 160], delay: 0 },
  { from: [372, 34], to: [598, 260], caption: "explorations feed", side: "right", cap: [500, 147], delay: 0 },
  // Studio → Labs: revenue funds, the other side of that line (light 500–1200 ms)
  { from: [107, 249], to: [337, 19], caption: "revenue funds", side: "left", cap: [206, 134], delay: 500 },
];

/** Two 6-unit strokes at ±45° behind the tip: one horizontal, one vertical, for a 45° edge. */
function arrow(e: Edge): string {
  const sx = Math.sign(e.from[0] - e.to[0]), sy = Math.sign(e.from[1] - e.to[1]);
  const [x, y] = e.to;
  return `M${x + 6 * sx} ${y}H${x}V${y + 6 * sy}`;
}

const pct = (p: P) => ({ left: `${(p[0] / VB.w) * 100}%`, top: `${(p[1] / VB.h) * 100}%` });

export function ArmsDiagram({ id = "arms-heading", title = "How the arms connect" }: { id?: string; title?: string }) {
  return (
    <section className={site.section} aria-labelledby={id}>
      <h2 id={id} className={site.h2}>
        {title}
      </h2>
      <div className={styles.figure} aria-hidden="true" data-light-once data-reveal-item>
        <div className={styles.box}>
          <svg className={styles.svg} viewBox={`0 0 ${VB.w} ${VB.h}`} preserveAspectRatio="xMidYMid meet" focusable="false">
            {EDGES.map((e, i) => (
              <g key={i}>
                <path className={styles.edge} d={`M${e.from[0]} ${e.from[1]}L${e.to[0]} ${e.to[1]}`} />
                <path className={styles.edge} d={arrow(e)} />
                <path
                  className={styles.travel}
                  d={`M${e.from[0]} ${e.from[1]}L${e.to[0]} ${e.to[1]}`}
                  pathLength={100}
                  style={{ "--delay": `${e.delay}ms` } as CSSProperties}
                />
              </g>
            ))}
          </svg>
          {Object.entries(NODES).map(([arm, n]) => (
            <span key={arm} className={styles.node} data-arm={arm} style={{ ...pct(n.at), "--accent": `var(--${arm})` } as CSSProperties}>
              <span className={styles.dot} />
              <span className={styles.name} translate="no">
                {n.name}
              </span>
            </span>
          ))}
          {EDGES.map((e, i) => (
            <span key={i} className={styles.caption} data-side={e.side} style={e.side === "right" ? pct(e.cap) : { right: `${(1 - e.cap[0] / VB.w) * 100}%`, top: `${(e.cap[1] / VB.h) * 100}%` }}>
              {e.caption}
            </span>
          ))}
        </div>
      </div>
      {/* The relations as text: for assistive technology everywhere, and shown as the legend on a phone, where captions would cross the lines. */}
      <ul className={styles.legend} role="list">
        <li>Labs explorations feed Studio.</li>
        <li>Labs explorations feed Robotics.</li>
        <li>Studio revenue funds Labs.</li>
      </ul>
    </section>
  );
}
