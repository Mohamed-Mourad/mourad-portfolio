import { Hero } from "./_hero/Hero";
import { ArmsDiagram } from "./_sections/ArmsDiagram";
import { FounderNote } from "./_sections/FounderNote";
import { Latest } from "./_sections/Latest";
import { Statement } from "./_sections/Statement";
import { Footer } from "./_site/Footer";
import site from "./_site/site.module.css";

/**
 * The home page: the hero and its three arm cards, then the statement, how the arms connect,
 * latest from all three (hidden until there are three real items), the founder note, and the
 * footer. Specs: docs/design/morad-com/01–04, 09, 10 and 11.
 */
export default function HomePage() {
  return (
    <>
      <a className="skip" href="#arms">
        Skip to the three arms
      </a>
      <a className="skip" href="#footer-contact">
        Skip to contact
      </a>
      <main>
        <Hero />
        <div className={site.wrap}>
          <Statement />
          <ArmsDiagram />
          <Latest />
          <FounderNote />
        </div>
      </main>
      <Footer home />
    </>
  );
}
