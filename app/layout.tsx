import type { Metadata, Viewport } from "next";
import { Overpass } from "next/font/google";
import "./globals.css";

// Overpass descends from Highway Gothic, the lettering on road signs.
const overpass = Overpass({ variable: "--font-overpass", subsets: ["latin"] });

export const metadata: Metadata = {
  // Share images need an absolute address. Vercel fills this in by itself.
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: { default: "GitHub Recap: a daily commit race", template: "%s | GitHub Recap" },
  description:
    "Sign in with GitHub and race your friends. The most commits wins the day, the most days wins the month.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#8fc4de" },
    { media: "(prefers-color-scheme: dark)", color: "#060e15" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={overpass.variable}>
      <body>{children}</body>
    </html>
  );
}
