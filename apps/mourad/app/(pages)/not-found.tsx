import type { Metadata } from "next";
import { NotFoundContent } from "../_site/NotFoundContent";

export const metadata: Metadata = { title: "Not found · Mourad", robots: { index: false, follow: false } };

/** A 404 inside the inner pages (/careers while it is off): the layout already has the masthead and footer. */
export default function PagesNotFound() {
  return <NotFoundContent />;
}
