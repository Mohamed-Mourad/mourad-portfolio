"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A next/link that marks itself aria-current="page" when it points at the page being shown. */
export function CurrentLink({ href, className, children, ...rest }: { href: string; className?: string; children?: ReactNode; translate?: "no" | "yes" }) {
  const path = usePathname();
  return (
    <Link href={href} className={className} aria-current={path === href ? "page" : undefined} {...rest}>
      {children}
    </Link>
  );
}
