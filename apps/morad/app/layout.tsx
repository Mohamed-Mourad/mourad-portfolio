import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@morad/ui/tokens.css";
import "@morad/ui/base.css";
import "./globals.css";
import { fontVariables } from "./fonts";

export const metadata: Metadata = {
  title: "Morad",
  description:
    "Morad is one senior team with three arms: Labs, Studio and Robotics. Based in Cairo.",
};

export const viewport: Viewport = {
  themeColor: "#0c0c0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} data-env={process.env.NODE_ENV}>
      <body>
        <a className="skip" href="#arms">
          Skip to the three arms
        </a>
        {children}
      </body>
    </html>
  );
}
