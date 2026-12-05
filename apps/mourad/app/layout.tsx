import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@mourad/ui/tokens.css";
import "@mourad/ui/base.css";
import "./globals.css";
import { fontVariables } from "./fonts";
import dynamic from "next/dynamic";
import { SITE_BOOT } from "./_site/boot";
import { ButtonSquares } from "@mourad/ui/ButtonSquares";
import { Reveals } from "./_site/Reveals";
import { LateAnalytics } from "./_site/LateAnalytics";
import { pageMeta, SITE_URL } from "./_site/meta";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMeta({
    title: "Mourad",
    description: "Mourad is one senior team in Cairo: Studio builds software for clients, and Labs experiments in the open.",
    path: "/",
  }),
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
        <ButtonSquares />
        <LateAnalytics />
        {PlaceholderBadge ? <PlaceholderBadge /> : null}
      </body>
    </html>
  );
}
