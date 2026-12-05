import type { ButtonHTMLAttributes, ComponentType, ReactNode } from "react";
import styles from "./Button.module.css";

type LinkLike = ComponentType<{ href: string; className?: string; children?: ReactNode }>;

export type ButtonLook = {
  /** Primary: the one main action on a screen (an ink border). Secondary: its alternative (a quieter border). */
  kind?: "primary" | "secondary";
  /** Compact: the nav's Contact button, 36 px tall with a 44 px hit area. */
  size?: "default" | "compact";
  /** What follows the dashed rule: → for internal links and sending, ↗ for external links, + for opening in place. */
  sign?: ReactNode;
  /** The squares' color on hover: an arm's, or the ink. */
  squares?: "ink" | "studio" | "labs";
};

/** The class names for a button's parts, for a component that renders its own element (the Start a project button). */
export const buttonClass = ({ kind = "primary", size = "default" }: Pick<ButtonLook, "kind" | "size"> = {}) =>
  [styles.button, styles[kind], size === "compact" ? styles.compact : ""].filter(Boolean).join(" ");
export const buttonParts = { label: styles.label, rule: styles.rule, sign: styles.sign };
export const squaresClass = (squares: NonNullable<ButtonLook["squares"]>) => styles[`sq_${squares}`] ?? "";

/**
 * The lens: the label again, in black, over the real one, shown only round the cursor (a mask set
 * by --mx and --my), so letters under the glow's bright core turn black and stay readable.
 */
export function ButtonLens({ children, sign = "→" }: { children: ReactNode; sign?: ReactNode }) {
  return (
    <span className={styles.lens} aria-hidden="true">
      <span className={styles.label}>{children}</span>
      <span className={styles.rule} />
      <span className={styles.sign}>{sign}</span>
    </span>
  );
}

/** The inside of every button: the label, the dashed rule, the sign, and the slot its squares are drawn in. */
export function ButtonInside({ children, sign = "→" }: { children: ReactNode; sign?: ReactNode }) {
  return (
    <>
      <span className={styles.squares} aria-hidden="true" />
      <span className={styles.label}>{children}</span>
      <span className={styles.rule} aria-hidden="true" />
      <span className={styles.sign} aria-hidden="true">
        {sign}
      </span>
      <ButtonLens sign={sign}>{children}</ButtonLens>
    </>
  );
}

/**
 * The site's button (docs/plans/00-overview.md, CTA system; founder, 5 Dec 2026): square, a 1 px
 * border, the label in mono capitals, a dashed rule, then a sign. On hover or keyboard focus the
 * hero grid's squares dissolve in over it and in a ring two cells deep round it (ButtonSquares.tsx,
 * mounted once per app); the squares near the cursor glow, and the letters under the glow turn black. A link with `href`, a <button> without.
 */
export function Button({
  href,
  as: Link,
  kind,
  size,
  sign,
  squares = "ink",
  className: extra,
  children,
  ...rest
}: ButtonLook & { href?: string; as?: LinkLike; className?: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  // The squares' color is a class (a custom property the squares read), so it passes through any link component.
  const className = [buttonClass({ kind, size }), styles[`sq_${squares}`], extra].filter(Boolean).join(" ");
  const inside = <ButtonInside sign={sign}>{children}</ButtonInside>;
  if (href) {
    if (Link)
      return (
        <Link href={href} className={className}>
          {inside}
        </Link>
      );
    return (
      <a href={href} className={className}>
        {inside}
      </a>
    );
  }
  return (
    <button type="button" {...rest} className={className}>
      {inside}
    </button>
  );
}
