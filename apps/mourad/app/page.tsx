import { Hero } from "./_hero/Hero";
import { HowWeWork } from "./_how/HowWeWork";
import { News } from "./_news/News";
import { Footer } from "./_site/Footer";

/**
 * The home page (16-home-v2.md): the hero and its three arm cards, then 01 News, 02 How we work and
 * 03 a line from the founder, then the footer. The founder's line is still to come.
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
        <News />
        <HowWeWork />
      </main>
      <Footer />
    </>
  );
}
