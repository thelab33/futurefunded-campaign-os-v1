import { invitationAcceptanceEnabled, invitationEnabled } from "@/server/organizer/production-invitation-policy";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationAcceptanceClient } from "@/components/organizer/InvitationAcceptanceClient";

// Development-only onboarding page. No invitation token is supplied to the
// server component or serialized into Next.js HTML.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Accept organizer invitation | FutureFunded",
  description: "Secure organizer invitation acceptance.",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function OrganizerInvitationAcceptPage() {
  if (!invitationAcceptanceEnabled()&&(process.env.NODE_ENV !== "development" ||
      process.env.FF_DEVELOPMENT_STUDIO !== "1")) {
    notFound();
  }
  return <InvitationAcceptanceClient />;
}
