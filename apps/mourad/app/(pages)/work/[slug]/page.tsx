import type { CSSProperties, ReactNode } from "react";
import { ViewTransition } from "react";
import Link from "next/link";
import { work, workItem, type Arm, type NewsItem, type NewsTile } from "@mourad/content";
import { Button } from "@mourad/ui/Button";
import { SectionBody, sectionsOf } from "../../../_work/article";
import { Contents } from "../../../_work/Contents";
import { Plate } from "../../../_work/Plate";
import { pageMeta, SITE_URL } from "../../../_site/meta";
import styles from "../../../_work/work.module.css";

/*
  /work/<slug>: a project's page (docs/design/mourad-com/20-work-page.md). Static: one page per real
  News item with a /work href, built ahead; any other slug is a real 404.
*/

export const dynamicParams = false;

export function generateStaticParams() {
  return work().map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const { item } = workItem(slug);
  return pageMeta({
    title: `${item.title} · Mourad`,
    description: item.summary,
    path: `/work/${slug}`,
  });
}

const ARM_NAME: Record<Arm, string> = { labs: "Labs", studio: "Studio" };
const monthYear = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const started = (d: string) => monthYear.format(new Date(`${d}T00:00:00Z`));

type ImageTile = Extract<NewsTile, { kind: "image" }>;
const isImage = (t: NewsTile): t is ImageTile => t.kind === "image" && !!t.image;

export default async function WorkPage({ params }: Props) {
  const { slug } = await params;
  const { item, body } = workItem(slug);
  const sections = sectionsOf(body);
  const [lead, ...rest] = item.tiles.filter(isImage);
  const feature = item.tiles.find((t) => t.kind === "feature");

  // Figures an article places itself (<Shot n={k} />, k the tile's index) leave the default gallery.
  const placed = new Set([...body.matchAll(/<Shot\s+n=\{(\d+)\}/g)].map((m) => Number(m[1])));
  const gallery = rest.filter((t) => !placed.has(item.tiles.indexOf(t)));
  const shot = ({ n }: { n: number }) => {
    const t = item.tiles[n];
    return t && isImage(t) ? <Plate tile={t} caption /> : null;
  };
  // The gallery follows "What we built", or the second section if an article has no such heading.
  const afterBuilt = Math.max(
    0,
    sections.findIndex((s) => /^what we built/i.test(s.title)),
  );
  const galleryAfter = afterBuilt || Math.min(1, sections.length - 1);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: item.title,
    description: item.summary,
    dateCreated: item.date,
    url: `${SITE_URL}/work/${slug}`,
    author: { "@type": "Organization", name: "Mourad", url: SITE_URL },
  };

  return (
    <article
      className={styles.work}
      style={{ "--accent": `var(--${item.arm})` } as CSSProperties}
      aria-labelledby="work-title"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <header className={styles.header}>
        <p className={styles.meta}>
          <span className={styles.dot} aria-hidden="true" />
          <span translate="no">{ARM_NAME[item.arm]}</span>
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, </span>
          {item.kind}
          <span aria-hidden="true"> · </span>
          <span className="sr-only">, </span>
          <time dateTime={item.date}>Started {started(item.date)}</time>
        </p>
        <ViewTransition name={`work-title-${slug}`}>
          <h1 id="work-title" className={styles.title} translate="no">
            {item.title}
          </h1>
        </ViewTransition>
        <p className={styles.standfirst}>{item.summary}</p>
      </header>

      {lead ? (
        <div className={styles.lead}>
          <Plate tile={lead} lead />
        </div>
      ) : null}

      <div className={styles.body}>
        <aside className={styles.side}>
          <Contents sections={sections.map(({ id, title }) => ({ id, title }))} />
        </aside>

        <div className={styles.article}>
          {await Promise.all(
            sections.map(async (s, k) => (
              <section key={s.id} className={styles.section} aria-labelledby={s.id}>
                <h2 id={s.id} className={styles.h2} tabIndex={-1}>
                  {s.title}
                </h2>
                <div className={styles.prose}>
                  <SectionBody source={s.source} shot={shot} />
                </div>
                {k === 0 && feature?.kind === "feature" ? (
                  <FeatureLine text={feature.text} />
                ) : null}
                {k === galleryAfter && gallery.length ? <Gallery tiles={gallery} /> : null}
              </section>
            )),
          )}

          <Facts item={item} />
          <Action item={item} />
        </div>
      </div>

      <MoreWork slug={slug} />
    </article>
  );
}

function FeatureLine({ text }: { text: string }) {
  return (
    <p className={styles.featureLine}>
      <span className={styles.featureLabel}>
        <span className={styles.dot} aria-hidden="true" />
        Feature
      </span>
      <span className={styles.featureText}>{text}</span>
    </p>
  );
}

/** The other screenshots: two across, the first spanning both when there are one or three. */
function Gallery({ tiles }: { tiles: ImageTile[] }) {
  return (
    <div className={styles.gallery}>
      {tiles.map((t, k) => (
        <Plate key={t.image} tile={t} caption wide={k === 0 && tiles.length % 2 === 1} />
      ))}
    </div>
  );
}

/** Facts (1.7): each row only when it has a value. */
function Facts({ item }: { item: NewsItem }) {
  const rows: [string, ReactNode][] = [
    [
      "Arm",
      <span key="arm" translate="no">
        {ARM_NAME[item.arm]}
      </span>,
    ],
    ["Kind", item.kind],
    [
      "Started",
      <time key="d" dateTime={item.date}>
        {started(item.date)}
      </time>,
    ],
  ];
  if (item.status) rows.push(["Status", item.status]);
  if (item.stack) rows.push(["Stack", item.stack.join(", ")]);
  if (item.links)
    rows.push([
      "Links",
      <span key="l" className={styles.links}>
        {item.links.map((l) => (
          <a key={l.href} href={l.href} rel="noopener">
            {l.label}
            <span aria-hidden="true"> ↗</span>
          </a>
        ))}
      </span>,
    ]);
  return (
    <dl className={styles.facts}>
      {rows.map(([k, v]) => (
        <div key={k} className={styles.fact}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The one action (1.8). Studio: Start a project, to /contact's Studio route. Labs: the public code,
 * if the item links to it; otherwise the secondary Get in touch.
 */
function Action({ item }: { item: NewsItem }) {
  const code = item.links?.find((l) => /github\.com|gitlab\.com/.test(l.href));
  return (
    <div className={styles.action}>
      {item.arm === "studio" ? (
        <Button href="/contact" as={Link} squares="studio">
          Start a project
        </Button>
      ) : code ? (
        <Button href={code.href} sign="↗" squares="labs">
          See the code
        </Button>
      ) : (
        <Button href="/contact" as={Link} kind="secondary">
          Get in touch
        </Button>
      )}
    </div>
  );
}

/** More work (1.9): up to three other projects, newest first, as News's rows. */
function MoreWork({ slug }: { slug: string }) {
  const others = work()
    .filter((w) => w.slug !== slug)
    .slice(0, 3);
  if (!others.length) return null;
  return (
    <section className={styles.more} aria-labelledby="more-work">
      <h2 id="more-work" className={styles.moreTitle}>
        More work
      </h2>
      <ol className={styles.moreList} role="list">
        {others.map(({ slug: s, item }) => (
          <li
            key={s}
            className={styles.moreRow}
            style={{ "--accent": `var(--${item.arm})` } as CSSProperties}
          >
            <time className={styles.moreDate} dateTime={item.date}>
              <span className="sr-only">Started </span>
              {started(item.date)}
            </time>
            <ViewTransition name={`work-title-${s}`}>
              <Link className={styles.moreName} href={item.href} translate="no">
                {item.title}
              </Link>
            </ViewTransition>
            <span className={styles.moreArm}>
              <span className={styles.dot} aria-hidden="true" />
              <span translate="no">{ARM_NAME[item.arm]}</span>
            </span>
            <span className={styles.moreArrow} aria-hidden="true">
              →
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
