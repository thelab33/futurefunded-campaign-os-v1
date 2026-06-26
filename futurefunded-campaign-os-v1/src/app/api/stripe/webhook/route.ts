import { NextResponse } from "next/server";
import Stripe from "stripe";
import { upsertVerifiedDonationFromWebhook } from "../../../../lib/donation-ledger";
import {
  donationPreviewFromCheckoutSession,
  donationPreviewFromPaymentIntent,
} from "../../../../lib/stripe-webhook-events";

export const runtime = "nodejs";

function json(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status });
}

function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey || !secretKey.startsWith("sk_") || secretKey.includes("replace_me")) {
    return null;
  }

  return new Stripe(secretKey);
}

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe) {
    return json(503, {
      ok: false,
      error: "Stripe secret key is not configured.",
    });
  }

  if (
    !webhookSecret ||
    !webhookSecret.startsWith("whsec_") ||
    webhookSecret.includes("replace_me")
  ) {
    return json(503, {
      ok: false,
      error: "Stripe webhook secret is not configured.",
    });
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return json(400, {
      ok: false,
      error: "Missing Stripe-Signature header.",
    });
  }

  let event: Stripe.Event;

  try {
    const rawBody = await request.text();
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Webhook signature verification failed.";

    return json(400, {
      ok: false,
      error: message,
    });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const preview = donationPreviewFromCheckoutSession(event, session);
        const ledger = await upsertVerifiedDonationFromWebhook(preview);

        console.info("[FutureFunded webhook] checkout.session.completed", {
          preview,
          ledger,
        });

        return json(200, {
          ok: true,
          received: true,
          eventId: event.id,
          eventType: event.type,
          preview,
          ledger,
        });
      }

      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        const preview = donationPreviewFromPaymentIntent(event, paymentIntent);
        const ledger = await upsertVerifiedDonationFromWebhook(preview);

        console.info("[FutureFunded webhook] payment_intent.succeeded", {
          preview,
          ledger,
        });

        return json(200, {
          ok: true,
          received: true,
          eventId: event.id,
          eventType: event.type,
          preview,
          ledger,
        });
      }

      default:
        console.info("[FutureFunded webhook] ignored event", {
          eventId: event.id,
          eventType: event.type,
        });

        return json(200, {
          ok: true,
          received: true,
          ignored: true,
          eventId: event.id,
          eventType: event.type,
        });
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Webhook handler failed.";

    return json(500, {
      ok: false,
      error: message,
      eventId: event.id,
      eventType: event.type,
    });
  }
}
