import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Suspense } from "react";
import { Clarity } from "@/components/analytics/clarity";
import { ConsentBanner } from "@/components/analytics/consent-banner";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { LiveStrip } from "@/components/live/live-strip";
import { StarNudge } from "@/components/share/star-nudge";
import { APP_URL } from "@/lib/app-url";
import "@/app/globals.css";
import {
  APP_NAME,
  SEO_DESCRIPTION,
  SEO_KEYWORDS,
  SEO_TITLE,
} from "@/constants";
import { AnalyticsSession } from "@/components/analytics/analytics-session";

const mono = localFont({
  variable: "--font-mono",
  src: "./fonts/commit-mono-latin-400-normal.woff2",
});
const sans = localFont({
  variable: "--font-sans",
  src: [
    { path: "./fonts/geist-sans-latin-400-normal.woff2", weight: "400" },
    { path: "./fonts/geist-sans-latin-500-normal.woff2", weight: "500" },
    { path: "./fonts/geist-sans-latin-600-normal.woff2", weight: "600" },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: SEO_TITLE,
    template: `%s | ${APP_NAME}`,
  },
  description: SEO_DESCRIPTION,
  applicationName: APP_NAME,
  keywords: SEO_KEYWORDS,
  category: "technology",
  creator: APP_NAME,
  publisher: APP_NAME,
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "32x32" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/icons/apple-icon.png",
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: SEO_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${sans.variable} ${mono.variable}`}
    >
      <body>
        <Suspense fallback={<aside className="live" />}>
          <LiveStrip />
        </Suspense>
        <Header />
        {children}
        <Footer />
        <StarNudge />
        <ConsentBanner />
        <Clarity />
        <Suspense>
          <AnalyticsSession />
        </Suspense>
      </body>
    </html>
  );
}
