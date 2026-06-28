import "./globals.css"
import type { Metadata, Viewport } from "next";
import "../styles/campaign-os.css";
import "./v14f-polish.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://getfuturefunded.com"),
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/apple-touch-icon.svg",
  },

  title: "FutureFunded Campaign OS",
  description: "Premium fundraising campaign operating system for teams, schools, clubs, and nonprofits.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6fbff",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
