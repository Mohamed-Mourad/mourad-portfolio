import type { Metadata } from "next";
import { Footer } from "./_site/Footer";
import { NotFoundContent } from "./_site/NotFoundContent";
import site from "./_site/site.module.css";

export const metadata: Metadata = { title: "Not found · Mourad", robots: { index: false, follow: false } };

/** The 404 for any unknown path: no masthead (the name is the page's top), the footer. No client script. Spec: 14-other-pages.md. */
export default function NotFound() {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <main id="main" tabIndex={-1} className={site.wrap}>
        <NotFoundContent />
      </main>
      <Footer />
    </>
  );
}
