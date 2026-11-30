import type { ReactNode } from "react";
import localFont from "next/font/local";

const studioSans = localFont({
  src: "../../../components/home/fonts/dm-sans.woff2",
  variable: "--font-ff-studio-sans", weight: "100 900", display: "swap",
});
const studioDisplay = localFont({
  src: "../../../components/home/fonts/dm-serif-display.woff2",
  variable: "--font-ff-studio-display", weight: "400", display: "swap",
});

export default function OrganizerCampaignLayout({ children }: { children: ReactNode }) {
  return <div className={`${studioSans.variable} ${studioDisplay.variable}`}>{children}</div>;
}
