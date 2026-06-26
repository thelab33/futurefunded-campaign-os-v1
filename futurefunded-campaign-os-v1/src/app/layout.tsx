import type { Metadata } from "next";
import "@/styles/campaign-os.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://getfuturefunded.com"),
  title: "FutureFunded Campaign OS",
  description: "A premium campaign operating system for youth teams, schools, clubs, and nonprofits.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
