import { existsSync } from "node:fs";
import { join } from "node:path";
import { ViewTransition, type CSSProperties } from "react";
import Link from "next/link";
import { news, type Arm, type NewsItem, type NewsTile } from "@mourad/content";
import { PlaceholderPlate } from "@mourad/ui/PlaceholderPlate";
import { Section } from "../_site/Section";
import { NewsControls } from "./NewsControls";
import styles from "./news.module.css";

const ARM_NAME: Record<Arm, string> = { labs: "Labs", studio: "Studio" };
/* Dates are start dates (16-home-v2.md, 4.1 "Real items"), shown to the month and labelled "Started". */
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
/** "Now" on the ruler: when this module was loaded, which for the static home page is the build. */
const NOW = Date.now();

/**
 * Section 01, News (16-home-v2.md, section 4.1): the latest work from both arms, as an index.
 * The list is at the left; at the right, one preview: a bento of the attended item's screenshots and
 * features. Server-rendered and complete without JavaScript (the newest item previewed). A small
 * island (NewsControls) moves the preview to the row being pointed at or focused.
 */
export function News() {
  const items = news();
  if (!items) return null;

  return (
    <Section
      id="news"
      pin={{ count: items.length, align: "start" }}
      title={
        <>
          What&rsquo;s <em>new</em>
        </>
      }
    >
      <NewsControls board="news-board" />
      <div id="news-board" className={styles.board} data-reveal-item>
        <Ruler items={items} />
        <div className={styles.index}>
          <ol className={styles.rows} role="list">
            {items.map((it, i) => (
              <Row key={i} item={it} i={i} />
            ))}
          </ol>
          <div className={styles.previews} aria-hidden="true" data-previews>
            {items.map((it, i) => (
              <Bento key={i} item={it} i={i} />
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function accent(arm: Arm) {
  return { "--accent": `var(--${arm})` } as CSSProperties;
}

/** The engraved still beside a real image, if scripts/engrave has made one. */
function engravedFor(image: string): string | null {
  const still = image.replace(/\.\w+$/, ".engraved.webp");
  return existsSync(join(process.cwd(), "public", still)) ? still : null;
}

/** An image tile: engraved at rest and developing into the real image when previewed; or its placeholder plate. */
function TileImage({ tile }: { tile: Extract<NewsTile, { kind: "image" }> }) {
  if (!tile.image) return <PlaceholderPlate brief={tile.brief} className={styles.fill} />;
  const engraved = engravedFor(tile.image);
  // Plain <img>: the engraved still must land on the page's bar period pixel for pixel, as the
  // works' stills do, so it is never resampled by an image optimiser.
  /* eslint-disable @next/next/no-img-element */
  return (
    <span className={styles.fill} data-develop={engraved ? "" : undefined}>
      {engraved ? (
        <picture>
          <source srcSet={engraved.replace(/\.webp$/, ".avif")} type="image/avif" />
          <img className={styles.engraved} src={engraved} alt="" loading="lazy" decoding="async" />
        </picture>
      ) : null}
      <img
        className={styles.real}
        data-zoomable
        src={tile.image}
        alt={tile.alt ?? ""}
        loading="lazy"
        decoding="async"
      />
    </span>
  );
  /* eslint-enable @next/next/no-img-element */
}

function Row({ item, i }: { item: NewsItem; i: number }) {
  const first = item.tiles[0];
  return (
    <li
      className={styles.row}
      data-i={i}
      data-arm={item.arm}
      data-on={i === 0 ? "" : undefined}
      style={accent(item.arm)}
      data-placeholder={item.placeholder ? `News item ${i + 1}` : undefined}
    >
      {/* PLACEHOLDER when item.placeholder: preview builds only (16-home-v2.md, section 2) */}
      {first?.kind === "image" ? (
        <span className={styles.rowThumb} aria-hidden="true">
          <TileImage tile={first} />
        </span>
      ) : null}
      <time className={styles.rowDate} dateTime={item.date}>
        <span className="sr-only">Started </span>
        {monthYear.format(utc(item.date))}
      </time>
      {item.href.startsWith("/work/") ? (
        // The title carries over to its project page (20-work-page.md, section 2).
        <ViewTransition name={`work-title-${item.href.slice(6)}`}>
          <Link className={styles.rowTitle} href={item.href} translate="no">
            {item.title}
          </Link>
        </ViewTransition>
      ) : (
        <a className={styles.rowTitle} href={item.href} translate="no">
          {item.title}
        </a>
      )}
      <span className={styles.rowArm}>
        <span className={styles.dot} aria-hidden="true" />
        <span translate="no">{ARM_NAME[item.arm]}</span>
        <span className="sr-only">
          , {item.kind}. {item.summary}
        </span>
      </span>
      {/* The summary, seen only in the phones' one-project view (22-scroll-pins.md, section 2);
          assistive tech already reads it with the arm above. */}
      <span className={styles.rowSummary} aria-hidden="true">
        {item.summary}
      </span>
      {/* → : each row opens its article on this site (/work/<slug>), so the sign is internal (00-overview, CTA system). */}
      {/* The tag (23-row-tag.md): on hover, squares round the arrow and the logo, drawn by row-tag.ts. */}
      <span className={styles.rowTag} aria-hidden="true" data-tag-slot data-logo={item.logo ? "" : undefined}>
        {item.logo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a 41 px mark, already sized
          <img className={styles.rowLogo} src={item.logo} alt="" loading="lazy" decoding="async" />
        ) : null}
        <span className={styles.rowArrow}>→</span>
      </span>
    </li>
  );
}

/**
 * The preview: a bento of the item's tiles (3 to 5; the first an image, the largest cell), then the
 * item's kind and start date (its arm is on its row), and its summary. Only the previewed item's bento shows; its tiles light
 * up one after another, opacity only.
 */
function Bento({ item, i }: { item: NewsItem; i: number }) {
  return (
    <figure
      className={styles.bento}
      data-i={i}
      data-on={i === 0 ? "" : undefined}
      style={accent(item.arm)}
    >
      <div className={styles.tiles} data-count={item.tiles.length}>
        {item.tiles.map((t, k) => (
          <div
            key={k}
            className={styles.tile}
            data-kind={t.kind}
            style={{ "--k": k } as CSSProperties}
          >
            {t.kind === "image" ? (
              <TileImage tile={t} />
            ) : (
              <p
                className={styles.feature}
                data-placeholder={item.placeholder ? "Feature" : undefined}
              >
                <span className={styles.featureLabel}>
                  <span className={styles.dot} aria-hidden="true" />
                  Feature
                </span>
                <span className={styles.featureText}>{t.text}</span>
              </p>
            )}
          </div>
        ))}
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.captionMeta}>
          <span>{item.kind}</span>
          <span className={styles.sep}>·</span>
          <time dateTime={item.date}>Started {monthYear.format(utc(item.date))}</time>
        </span>
        <span className={styles.captionSummary}>{item.summary}</span>
      </figcaption>
    </figure>
  );
}

/**
 * The dated ruler, read like the list: now at the left, back in time to the right. Month
 * boundaries are ticks below the axis, each month named in its own stretch; every item is a stem
 * topped by its arm's dot at its start date. The previewed item's stem is lit and shows its start month.
 * "Now" is the build date, so a deploy keeps it true.
 */
function Ruler({ items }: { items: NewsItem[] }) {
  const now = NOW;
  const oldest = utc(items.at(-1)!.date);
  const start = Date.UTC(oldest.getUTCFullYear(), oldest.getUTCMonth(), 1);
  const frac = (t: number) => Math.min(Math.max((now - t) / (now - start), 0), 1);
  const pct = (t: number) => `${(frac(t) * 100).toFixed(3)}%`;
  // Near either end the stem's label is pinned inward, so it never leaves the ruler (342 px on phones).
  const edge = (f: number) => (f < 0.15 ? "start" : f > 0.85 ? "end" : undefined);
  const months: number[] = [];
  for (
    let m = start;
    m <= now;
    m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)
  )
    months.push(m);

  return (
    <div className={styles.ruler} aria-hidden="true">
      <span className={styles.axis} />
      <span className={styles.month} style={{ left: "0%" }} />
      <span className={styles.now}>Now</span>
      {months.map((m, k) => {
        const next = Math.min(
          Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1),
          now,
        );
        // Name a month only where its stretch is wide enough to hold the name.
        const wide = frac(m) - frac(next) >= 0.08;
        return (
          <span key={m}>
            <span className={styles.month} style={{ left: pct(m) }} />
            {wide ? (
              <span
                className={styles.monthLabel}
                data-oldest={k === 0 ? "" : undefined}
                style={{ right: `calc(${(100 - frac(m) * 100).toFixed(3)}% + 8px)` }}
              >
                {month.format(new Date(m))}
                {k === 0 ? ` ${new Date(m).getUTCFullYear()}` : null}
              </span>
            ) : null}
          </span>
        );
      })}
      {items.map((it, i) => (
        <span
          key={i}
          className={styles.tick}
          data-i={i}
          data-arm={it.arm}
          data-on={i === 0 ? "" : undefined}
          data-edge={edge(frac(utc(it.date).getTime()))}
          style={{ left: pct(utc(it.date).getTime()), ...accent(it.arm) }}
        >
          <span className={styles.tickDot} />
          <span className={styles.tickDate}>Started {month.format(utc(it.date))}</span>
        </span>
      ))}
    </div>
  );
}
