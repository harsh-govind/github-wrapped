import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

// Overpass descends from Highway Gothic, the lettering on road signs.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });

export const metadata: Metadata = {
  // Share images need an absolute address. Vercel fills this in by itself.
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: "GitHub Recap: your year on GitHub", template: "%s | GitHub Recap" },
  description:
    "Paste a GitHub profile link and see the year’s streaks, firsts and biggest days laid out along a road.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#d6e5eb" },
    { media: "(prefers-color-scheme: dark)", color: "#0e181d" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
