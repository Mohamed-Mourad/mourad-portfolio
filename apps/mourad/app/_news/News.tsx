import { existsSync } from "node:fs";
import { join } from "node:path";
import type { CSSProperties } from "react";
import { news, previewPlaceholders, type Arm, type NewsItem } from "@mourad/content";
import { PlaceholderPlate } from "@mourad/ui/PlaceholderPlate";
import { Section } from "../_site/Section";
import { NewsFilter } from "./NewsFilter";
import styles from "./news.module.css";

const ARM_NAME: Record<Arm, string> = { labs: "Labs", studio: "Studio", robotics: "Robotics" };
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const dayShort = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const utc = (d: string) => new Date(`${d}T00:00:00Z`);
/** "Now" on the ruler: when this module was loaded, which for the static home page is the build. */
const NOW = Date.now();

/** Where an item sits in the light table, by its place in the visible list. */
export type Slot = "feature" | "side" | "row";
const slotOf = (i: number): Slot => (i === 0 ? "feature" : i < 3 ? "side" : "row");

/**
 * Section 01, News (16-home-v2.md, section 4.1): the latest work from all three arms.
 * Server-rendered and complete without JavaScript (all arms, the light table). The filter is a
 * small island that hides items and re-slots the rest. In preview builds the index layout is
 * rendered too, and ?news=index shows it, so the founder can compare the two.
 */
export function News() {
  const items = news();
  if (!items) return null;
  const variants = previewPlaceholders();
  const counts = { all: items.length, labs: 0, studio: 0, robotics: 0 };
  for (const it of items) counts[it.arm] += 1;

  return (
    <Section
      id="news"
      n="01"
      title={
        <>
          What&rsquo;s <em>new</em>
        </>
      }
      line="The latest from Labs, Studio and Robotics."
      linePlaceholder="News line"
      aside={<NewsFilter counts={counts} board="news-board" variants={variants} />}
    >
      <div id="news-board" className={styles.board} data-filter="all" data-variant="table" data-current="0" data-reveal-item>
        <Ruler items={items} />
        <ol className={styles.table} role="list">
          {items.map((it, i) => (
            <TableItem key={`${it.date}-${it.title}`} item={it} i={i} />
          ))}
        </ol>
        {variants ? <Index items={items} /> : null}
      </div>
    </Section>
  );
}

function accent(arm: Arm) {
  return { "--accent": `var(--${arm})` } as CSSProperties;
}

/** The engraved still beside the real image, if scripts/engrave has made one. */
function engravedFor(image: string): string | null {
  const still = image.replace(/\.\w+$/, ".engraved.webp");
  return existsSync(join(process.cwd(), "public", still)) ? still : null;
}

/** The item's image: engraved at rest, developing into the real image on attention; or its placeholder plate. */
function Media({ item, ratio }: { item: NewsItem; ratio?: string }) {
  if (!item.image) return <PlaceholderPlate brief={item.brief ?? "Image"} ratio={ratio} className={styles.plate} />;
  const engraved = engravedFor(item.image);
  // Plain <img>: the engraved still must land on the page's bar period pixel for pixel, as the
  // works' stills do, so it is never resampled by an image optimiser.
  /* eslint-disable @next/next/no-img-element */
  return (
    <span className={styles.plate} style={ratio ? ({ "--ratio": ratio } as CSSProperties) : undefined} data-develop={engraved ? "" : undefined}>
      {engraved ? <img className={styles.engraved} src={engraved} alt="" loading="lazy" decoding="async" /> : null}
      <img className={styles.real} src={item.image} alt={item.alt ?? ""} loading="lazy" decoding="async" />
    </span>
  );
  /* eslint-enable @next/next/no-img-element */
}

function Meta({ item }: { item: NewsItem }) {
  return (
    <p className={styles.meta} style={accent(item.arm)}>
      <span className={styles.dot} aria-hidden="true" />
      <span translate="no">{ARM_NAME[item.arm]}</span>
      <span className={styles.sep} aria-hidden="true">
        ·
      </span>
      <span>{item.kind}</span>
      <span className={styles.sep} aria-hidden="true">
        ·
      </span>
      <time dateTime={item.date}>{day.format(utc(item.date))}</time>
    </p>
  );
}

function TableItem({ item, i }: { item: NewsItem; i: number }) {
  const slot = slotOf(i);
  return (
    <li
      className={styles.item}
      data-i={i}
      data-arm={item.arm}
      data-slot={slot}
      data-placeholder={item.placeholder ? `News item ${i + 1}` : undefined}
    >
      {/* PLACEHOLDER when item.placeholder: preview builds only (16-home-v2.md, section 2) */}
      <span className={styles.media}>
        <Media item={item} />
      </span>
      <Meta item={item} />
      <h3 className={styles.title}>
        <a className={styles.link} href={item.href}>
          {item.title}
          <span className={styles.arrow} aria-hidden="true">
            ↗
          </span>
        </a>
      </h3>
      <p className={styles.summary}>{item.summary}</p>
    </li>
  );
}

/**
 * The dated ruler, read like the light table: now at the left, back in time to the right. Month
 * boundaries are ticks below the axis, each month named in its own stretch; every item is a stem
 * topped by its arm's dot at its exact date. Attending an item lights its stem and shows its date
 * (news.module.css, :has). "Now" is the build date, so a deploy keeps it true.
 */
function Ruler({ items }: { items: NewsItem[] }) {
  const now = NOW;
  const oldest = utc(items.at(-1)!.date);
  const start = Date.UTC(oldest.getUTCFullYear(), oldest.getUTCMonth(), 1);
  const frac = (t: number) => Math.min(Math.max((now - t) / (now - start), 0), 1);
  const pct = (t: number) => `${(frac(t) * 100).toFixed(3)}%`;
  const months: number[] = [];
  for (let m = start; m <= now; m = Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1)) months.push(m);

  return (
    <div className={styles.ruler} aria-hidden="true">
      <span className={styles.axis} />
      <span className={styles.month} style={{ left: "0%" }} />
      <span className={styles.now}>Now</span>
      {months.map((m, k) => {
        const next = Math.min(Date.UTC(new Date(m).getUTCFullYear(), new Date(m).getUTCMonth() + 1, 1), now);
        // Name a month only where its stretch is wide enough to hold the name.
        const wide = frac(m) - frac(next) >= 0.08;
        return (
          <span key={m}>
            <span className={styles.month} style={{ left: pct(m) }} />
            {wide ? (
              <span className={styles.monthLabel} style={{ right: `calc(${(100 - frac(m) * 100).toFixed(3)}% + 8px)` }}>
                {month.format(new Date(m))}
                {k === 0 ? ` ${new Date(m).getUTCFullYear()}` : null}
              </span>
            ) : null}
          </span>
        );
      })}
      {items.map((it, i) => (
        <span key={i} className={styles.tick} data-i={i} data-arm={it.arm} style={{ left: pct(utc(it.date).getTime()), ...accent(it.arm) }}>
          <span className={styles.tickDot} />
          <span className={styles.tickDate}>{dayShort.format(utc(it.date))}</span>
        </span>
      ))}
    </div>
  );
}

/** Preview only: the index layout, a typographic list with one still projection plate (variant B). */
function Index({ items }: { items: NewsItem[] }) {
  return (
    <div className={styles.index}>
      <ol className={styles.rows} role="list">
        {items.map((it, i) => (
          <li key={i} className={styles.row} data-i={i} data-arm={it.arm} style={accent(it.arm)}>
            <span className={styles.rowThumb}>
              <Media item={it} ratio="16 / 9" />
            </span>
            <time className={styles.rowDate} dateTime={it.date}>
              {day.format(utc(it.date))}
            </time>
            <span className={styles.rowArm}>
              <span className={styles.dot} aria-hidden="true" />
              <span translate="no">{ARM_NAME[it.arm]}</span>
            </span>
            <a className={styles.rowTitle} href={it.href}>
              {it.title}
            </a>
            <span className={styles.rowKind}>{it.kind}</span>
            <span className={styles.rowArrow} aria-hidden="true">
              ↗
            </span>
          </li>
        ))}
      </ol>
      <div className={styles.plates} aria-hidden="true">
        {items.map((it, i) => (
          <span key={i} className={styles.iplate} data-i={i}>
            <Media item={it} ratio="4 / 3" />
          </span>
        ))}
      </div>
    </div>
  );
}
