import "./globals.css";
import type { Metadata, Viewport } from "next";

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
    "fundraising software",
    "youth sports fundraising",
    "school fundraising",
    "nonprofit fundraising",
    "sponsor management",
    "campaign pages",
    "donation platform",
    "community fundraising",
    "FutureFunded",
  ],
  authors: [{ name: siteName, url: siteUrl }],
  creator: siteName,
  publisher: siteName,
  category: "fundraising software",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/icon.svg",
    apple: "/apple-touch-icon.svg",
  },
  openGraph: {
    title,
    description:
      "Launch polished fundraising pages with sponsor packages, giving flows, sharing, and operator readiness built in.",
    url: siteUrl,
    siteName,
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title,
    description:
      "Premium fundraising infrastructure for campaign pages, sponsors, giving, sharing, and launch readiness.",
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
  viewportFit: "cover",
  colorScheme: "light",
  themeColor: "#f4f7fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-ff-app="futurefunded"
      data-ff-layout-authority="v22a-apple-glass-light-root-layout"
      data-ff-visual-authority="page-module-homepage"
     data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
