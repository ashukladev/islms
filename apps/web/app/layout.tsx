import "./globals.css";
import { parseWebEnv } from "@incepto/config/env";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  metadataBase: new URL(parseWebEnv(process.env).SITE_URL),
  title: {
    default: "Incepto Scholars",
    template: "%s | Incepto Scholars",
  },
  description: "Incepto Scholars learning and leadership programmes.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
