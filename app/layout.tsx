import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { siteAddress } from "@/lib/address";
import { YEAR } from "@/lib/edition";
import "./globals.css";

const serif = localFont({ variable: "--font-serif", src: "./fonts/instrument-serif-latin-400-normal.woff2" });
const mono = localFont({ variable: "--font-mono", src: "./fonts/commit-mono-latin-400-normal.woff2" });
const sans = localFont({
  variable: "--font-sans",
  src: [
    { path: "./fonts/geist-sans-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/geist-sans-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/geist-sans-latin-600-normal.woff2", weight: "600" },
  ],
});

export const metadata: Metadata = {
  // Share images need an absolute address.
  metadataBase: siteAddress ? new URL(siteAddress) : undefined,
  title: { default: `GitHub Recap: watch your ${YEAR}`, template: "%s | GitHub Recap" },
  description: `Type a GitHub username and watch ${YEAR} as a short film, with a card to share.`,
};

export const viewport: Viewport = { themeColor: "#08080a", colorScheme: "dark" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
