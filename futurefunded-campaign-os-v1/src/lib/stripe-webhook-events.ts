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

export function donationPreviewFromCheckoutSession(
  event: Stripe.Event,
  session: Stripe.Checkout.Session,
): FutureFundedWebhookDonationPreview {
  const metadata = session.metadata ?? {};

  return {
    eventId: event.id,
    eventType: event.type,
    campaignSlug: toStringValue(metadata.campaignSlug, "connect-atx-elite"),
    campaignName: toStringValue(metadata.campaignName, "Campaign"),
    amountCents: toNumberValue(metadata.amountCents, session.amount_total ?? 0),
    donorDisplayName: toStringValue(metadata.donorDisplayName, "Campaign supporter"),
    anonymous: toBooleanValue(metadata.anonymous),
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

  return {
    eventId: event.id,
    eventType: event.type,
    campaignSlug: toStringValue(metadata.campaignSlug, "connect-atx-elite"),
    campaignName: toStringValue(metadata.campaignName, "Campaign"),
    amountCents: toNumberValue(metadata.amountCents, paymentIntent.amount_received || paymentIntent.amount),
    donorDisplayName: toStringValue(metadata.donorDisplayName, "Campaign supporter"),
    anonymous: toBooleanValue(metadata.anonymous),
    supportFocus: toStringValue(metadata.supportFocus, "season"),
    impactId: toStringValue(metadata.impactId, "custom"),
    paymentIntentId: paymentIntent.id,
  };
}
