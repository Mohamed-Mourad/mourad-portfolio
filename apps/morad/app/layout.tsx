import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@morad/ui/tokens.css";
import "@morad/ui/base.css";
import "./globals.css";
import { fontVariables } from "./fonts";
import dynamic from "next/dynamic";
import { SITE_BOOT } from "./_site/boot";
import { Reveals } from "./_site/Reveals";

export const metadata: Metadata = {
  title: "Morad",
  description:
    "Morad is one senior team with three arms: Labs, Studio and Robotics. Based in Cairo.",
};

export const viewport: Viewport = {
  themeColor: "#0c0c0d",
  colorScheme: "dark",
};

// Loaded only in development, so neither its script nor its styles reach a production page.
const PlaceholderBadge =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("./PlaceholderBadge").then((m) => m.PlaceholderBadge))
    : null;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <body>
        {/* Before first paint: the page's motion state and whether sections may reveal (_site/boot.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SITE_BOOT }} />
        {children}
        <Reveals />
        {PlaceholderBadge ? <PlaceholderBadge /> : null}
      </body>
    </html>
  );
}
