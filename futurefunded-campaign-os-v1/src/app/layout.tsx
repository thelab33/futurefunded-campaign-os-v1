import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

const siteUrl = "https://getfuturefunded.com";
const siteName = "FutureFunded";
const title = "FutureFunded Campaign OS";
const description =
  "Premium fundraising campaign operating system for teams, schools, clubs, nonprofits, and community programs.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: siteName,
  title: {
    default: title,
    template: `%s | ${siteName}`,
  },
  description,
  keywords: [
    "FutureFunded",
    "fundraising software",
    "campaign operating system",
    "youth sports fundraising",
    "school fundraising",
    "club fundraising",
    "nonprofit fundraising",
    "sponsor management",
    "campaign pages",
    "secure donation checkout",
    "community fundraising",
    "team sponsorship",
  ],
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  category: "fundraising software",
  alternates: {
    canonical: siteUrl,
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
    apple: "/apple-touch-icon.svg",
  },
  openGraph: {
    title,
    description:
      "Launch polished fundraising pages with sponsor packages, secure giving flows, sharing tools, ledger readiness, and operator workflows built in.",
    url: siteUrl,
    siteName,
    type: "website",
    locale: "en_US",
    images: [
      {
        url: "/og/connect-atx-elite.svg",
        width: 1200,
        height: 630,
        alt: "FutureFunded Campaign OS preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description:
      "Premium fundraising infrastructure for campaign pages, sponsors, giving, sharing, ledger readiness, and launch operations.",
    images: ["/og/connect-atx-elite.svg"],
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
  formatDetection: {
    telephone: false,
    date: false,
    address: false,
    email: false,
    url: false,
  },
  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#f4f7fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-ff-app="futurefunded"
      data-ff-layout-authority="v23-atlas-root-layout"
      data-ff-visual-authority="ff-component-authority"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body>{children}</body>
    </html>
  );
}
