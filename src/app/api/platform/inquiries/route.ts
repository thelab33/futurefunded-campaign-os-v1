import { after } from "next/server";
import { handleInquiry } from "@/server/platform/inquiry-handler";
import { processInquiryNotifications } from "@/server/platform/inquiry-notifications";
import { notificationSettings } from "@/server/platform/operator-config";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
export async function POST(request: Request) {
  const response = await handleInquiry(request);
  if (response.status === 202 && notificationSettings()) after(async () => {
    try { await processInquiryNotifications(); } catch { console.error("Inquiry notification queue needs attention."); }
  });
  return response;
}
