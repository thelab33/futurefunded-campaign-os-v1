"use server";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentOperator } from "@/server/platform/operator-auth";
import { operatorOrigin } from "@/server/platform/operator-config";
import { inquiryStates, setInquiryState, type InquiryState } from "@/server/platform/inbox-store";
import { processInquiryNotifications } from "@/server/platform/inquiry-notifications";
async function requireOperator() {
  if ((await headers()).get("origin") !== operatorOrigin) throw new Error("Open the private inbox to make changes.");
  const operator = await currentOperator();
  if (!operator) throw new Error("Sign in with an approved operator account.");
  return operator;
}
export async function updateInquiry(form: FormData) {
  const operator = await requireOperator();
  const id = String(form.get("id") ?? "");
  const status = String(form.get("status") ?? "");
  const revision = Number(form.get("revision"));
  if (!/^[a-f0-9-]{36}$/i.test(id) || !inquiryStates.includes(status as InquiryState) || !Number.isSafeInteger(revision) || revision<0) throw new Error("Invalid request update.");
  try { await setInquiryState(id,status as InquiryState,revision,createHash("sha256").update(operator.email).digest("hex")); }
  catch { redirect("/platform/inquiries?notice=conflict"); }
  revalidatePath("/platform/inquiries");
  redirect(`/platform/inquiries?request=${id}&notice=saved`);
}
export async function retryNotifications() {
  await requireOperator();
  try { await processInquiryNotifications(); } catch { redirect("/platform/inquiries?notice=queue-error"); }
  revalidatePath("/platform/inquiries");
  redirect("/platform/inquiries?notice=queue");
}
