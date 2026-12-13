import "./globals.css";
import { parseWebEnv } from "@incepto/config/env";
import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-playfair-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(parseWebEnv(process.env).SITE_URL),
  title: {
    default: "Incepto Scholars",
    template: "%s | Incepto Scholars",
  },
  description: "Incepto Scholars learning and leadership programmes.",
  icons: {
    icon: "/incepto_icon.png",
    shortcut: "/incepto_icon.png",
    apple: "/incepto_icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="bg-[var(--brand-background)] text-[var(--ink-primary)] font-[family-name:var(--font-sans)] antialiased">
        {children}
      </body>
    </html>
  );
}
