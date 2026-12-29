import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import { THEME_BOOT_SCRIPT } from "../src/ui/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Clearloop",
  description: "Prototype. Simulated data only.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className={GeistSans.className}>{children}</body>
    </html>
  );
}
