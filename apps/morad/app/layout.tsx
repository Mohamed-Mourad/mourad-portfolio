import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@morad/ui/tokens.css";
import "@morad/ui/base.css";
import "./globals.css";
import { fontVariables } from "./fonts";
import dynamic from "next/dynamic";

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
    <html lang="en" className={fontVariables}>
      <body>
        <a className="skip" href="#arms">
          Skip to the three arms
        </a>
        {children}
        {PlaceholderBadge ? <PlaceholderBadge /> : null}
      </body>
    </html>
  );
}
