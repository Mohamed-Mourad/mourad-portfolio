import { existsSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import type { NewsTile } from "@mourad/content";
import { webpSize } from "./article";
import styles from "./work.module.css";

type ImageTile = Extract<NewsTile, { kind: "image" }>;

/** The engraved still beside a capture (scripts/engrave), if there is one. */
function engravedOf(image: string): string | null {
  const still = image.replace(/\.\w+$/, ".engraved.webp");
  return existsSync(join(process.cwd(), "public", still)) ? still : null;
}

/**
 * A screenshot on its plate (20-work-page.md, 1.2 and 1.6). The plate's texture is the image's own
 * engraving, the site's bars of light, so the product UI sits over a texture, never a flat ground.
 * The screenshot develops from its engraving once, the first time it is in view (data-light-once,
 * Reveals.tsx); with no script, Stop motion or reduced motion the real image shows from the start.
 * Plain <img>: the engravings must land on the bar period pixel for pixel, never resampled.
 */
export function Plate({
  tile,
  lead = false,
  caption = false,
  wide = false,
}: {
  tile: ImageTile;
  lead?: boolean;
  caption?: boolean;
  wide?: boolean;
}) {
  if (!tile.image) return null;
  const engraved = engravedOf(tile.image);
  const size = webpSize(tile.image);
  const ratio = size ? `${size.w} / ${size.h}` : "16 / 10";
  const load = lead
    ? ({ loading: "eager", fetchPriority: "high" } as const)
    : ({ loading: "lazy" } as const);
  /* eslint-disable @next/next/no-img-element */
  return (
    <figure
      className={styles.figure}
      data-lead={lead ? "" : undefined}
      data-wide={wide ? "" : undefined}
    >
      <div
        className={styles.plate}
        data-light-once={engraved ? "" : undefined}
        style={{ "--ratio": ratio } as CSSProperties}
      >
        {engraved ? (
          <picture className={styles.texture}>
            <source srcSet={engraved.replace(/\.webp$/, ".avif")} type="image/avif" />
            <img src={engraved} alt="" loading={lead ? "eager" : "lazy"} decoding="async" />
          </picture>
        ) : null}
        <div className={styles.shot}>
          {engraved ? (
            <picture className={styles.engraved}>
              <source srcSet={engraved.replace(/\.webp$/, ".avif")} type="image/avif" />
              <img src={engraved} alt="" loading={lead ? "eager" : "lazy"} decoding="async" />
            </picture>
          ) : null}
          <img
            className={styles.real}
            src={tile.image}
            alt={tile.alt ?? ""}
            width={size?.w}
            height={size?.h}
            decoding="async"
            {...load}
          />
        </div>
      </div>
      {caption ? <figcaption className={styles.caption}>{tile.brief}</figcaption> : null}
    </figure>
  );
  /* eslint-enable @next/next/no-img-element */
}
