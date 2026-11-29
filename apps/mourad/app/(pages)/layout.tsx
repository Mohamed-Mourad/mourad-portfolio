import type { ReactNode } from "react";
import { Footer } from "../_site/Footer";
import { Masthead } from "../_site/Masthead";
import site from "../_site/site.module.css";

/** Every page but the home page: skip links, the compact masthead, the page, the footer (11-footer-and-site-layout.md). */
export default function PagesLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <a className="skip" href="#footer-contact">
        Skip to contact
      </a>
      <div className={site.wrap}>
        <Masthead />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <Footer />
    </>
  );
}
