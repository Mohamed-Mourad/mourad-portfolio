import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import localFont from "next/font/local";

// Instrument Serif 400, roman and italic. Files copied from @fontsource/instrument-serif 5.3.0
// (SIL OFL 1.1, license beside the files). Self-hosted: no font CDN at runtime.
export const serif = localFont({
  src: [
    {
      path: "../../../packages/ui/src/fonts/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../../packages/ui/src/fonts/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
  adjustFontFallback: "Times New Roman",
});

export const fontVariables = `${serif.variable} ${GeistSans.variable} ${GeistMono.variable}`;
