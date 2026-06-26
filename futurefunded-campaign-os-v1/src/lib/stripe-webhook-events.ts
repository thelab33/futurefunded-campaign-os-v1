import type Stripe from "stripe";

export type FutureFundedWebhookDonationPreview = {
  eventId: string;
  eventType: string;
  campaignSlug: string;
  campaignName: string;
  amountCents: number;
  donorDisplayName: string;
  anonymous: boolean;
  supportFocus: string;
  impactId: string;
  stripeSessionId?: string;
  paymentIntentId?: string;
};

function toStringValue(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function toNumberValue(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toBooleanValue(value: unknown) {
  return value === true || value === "true";
}

function isWeakDisplayName(value: string) {
  return !value || value === "Campaign supporter" || value === "Supporter";
}

function emailPrefix(email: string) {
  const prefix = email.split("@")[0] || "";
  return prefix
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function donorDisplayNameFromSources(options: {
  anonymous: boolean;
  metadata: Stripe.Metadata | null | undefined;
  customerName?: string | null;
  customerEmail?: string | null;
  receiptEmail?: string | null;
}) {
  if (options.anonymous) {
    return "Anonymous supporter";
  }

  const metadata = options.metadata ?? {};
  const metadataDisplay = toStringValue(metadata.donorDisplayName);
  const metadataName = toStringValue(metadata.donorName);
  const metadataEmail = toStringValue(metadata.donorEmail);
  const customerName = toStringValue(options.customerName);
  const customerEmail = toStringValue(options.customerEmail);
  const receiptEmail = toStringValue(options.receiptEmail);

  if (!isWeakDisplayName(metadataDisplay)) {
    return metadataDisplay;
  }

  if (metadataName) {
    return metadataName;
  }

  if (customerName) {
    return customerName;
  }

  const email = metadataEmail || customerEmail || receiptEmail;
  const prefix = email ? emailPrefix(email) : "";

  return prefix || "Campaign supporter";
}

export function donationPreviewFromCheckoutSession(
  event: Stripe.Event,
  session: Stripe.Checkout.Session,
): FutureFundedWebhookDonationPreview {
  const metadata = session.metadata ?? {};
  const anonymous = toBooleanValue(metadata.anonymous);

  return {
    eventId: event.id,
    eventType: event.type,
    campaignSlug: toStringValue(metadata.campaignSlug, "connect-atx-elite"),
    campaignName: toStringValue(metadata.campaignName, "Campaign"),
    amountCents: toNumberValue(metadata.amountCents, session.amount_total ?? 0),
    donorDisplayName: donorDisplayNameFromSources({
      anonymous,
      metadata,
      customerName: session.customer_details?.name,
      customerEmail: session.customer_details?.email,
    }),
    anonymous,
    supportFocus: toStringValue(metadata.supportFocus, "season"),
    impactId: toStringValue(metadata.impactId, "custom"),
    stripeSessionId: session.id,
    paymentIntentId:
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.payment_intent?.id,
  };
}

export function donationPreviewFromPaymentIntent(
  event: Stripe.Event,
  paymentIntent: Stripe.PaymentIntent,
): FutureFundedWebhookDonationPreview {
  const metadata = paymentIntent.metadata ?? {};
  const anonymous = toBooleanValue(metadata.anonymous);

  return {
    eventId: event.id,
    eventType: event.type,
    campaignSlug: toStringValue(metadata.campaignSlug, "connect-atx-elite"),
    campaignName: toStringValue(metadata.campaignName, "Campaign"),
    amountCents: toNumberValue(metadata.amountCents, paymentIntent.amount_received || paymentIntent.amount),
    donorDisplayName: donorDisplayNameFromSources({
      anonymous,
      metadata,
      receiptEmail: paymentIntent.receipt_email,
    }),
    anonymous,
    supportFocus: toStringValue(metadata.supportFocus, "season"),
    impactId: toStringValue(metadata.impactId, "custom"),
    paymentIntentId: paymentIntent.id,
  };
}
