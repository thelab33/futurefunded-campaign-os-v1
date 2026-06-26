import { NextResponse } from "next/server";
import Stripe from "stripe";
import { getCampaign } from "../../../../lib/campaign";

type CheckoutRequestBody = {
  campaignSlug?: string;
  amountCents?: number;
  donorEmail?: string;
  donorName?: string;
  anonymous?: boolean;
  supportFocus?: string;
};

const SUPPORT_FOCUS_LABELS: Record<string, string> = {
  season: "Full season fund",
  travel: "Travel and meals",
  gym: "Gym time and practice",
  gear: "Gear and essentials",
};

function jsonError(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

function getBaseUrl(request: Request) {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.PUBLIC_BASE_URL;

  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  return new URL(request.url).origin;
}

function normalizeEmail(value: unknown) {
  if (typeof value !== "string") return undefined;
  const email = value.trim();

  if (!email) return undefined;

  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return emailLooksValid ? email : undefined;
}

function normalizeName(value: unknown) {
  if (typeof value !== "string") return "";
  return value.trim().replace(/\s+/g, " ").slice(0, 80);
}

export async function POST(request: Request) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

  if (
    !stripeSecretKey ||
    !stripeSecretKey.startsWith("sk_") ||
    stripeSecretKey.includes("replace_me")
  ) {
    return jsonError(
      "Stripe is not configured yet. Add a real Stripe TEST secret key to .env.local and restart pnpm dev.",
      503,
    );
  }

  let body: CheckoutRequestBody;

  try {
    body = (await request.json()) as CheckoutRequestBody;
  } catch {
    return jsonError("Invalid checkout request.");
  }

  const campaignSlug = String(body.campaignSlug || "connect-atx-elite");
  const campaign = getCampaign(campaignSlug);

  const amountCents = Number(body.amountCents);
  const allowedAmounts = new Set(campaign.impact.map((item) => item.amountCents));

  if (!Number.isInteger(amountCents) || !allowedAmounts.has(amountCents)) {
    return jsonError("Choose a valid campaign amount.");
  }

  const impact = campaign.impact.find((item) => item.amountCents === amountCents);
  const supportFocus = String(body.supportFocus || "season");
  const supportFocusLabel = SUPPORT_FOCUS_LABELS[supportFocus] || SUPPORT_FOCUS_LABELS.season;
  const donorEmail = normalizeEmail(body.donorEmail);
  const donorName = normalizeName(body.donorName);
  const anonymous = body.anonymous === true;
  const donorDisplayName = anonymous
    ? "Anonymous supporter"
    : donorName || "Campaign supporter";
  const baseUrl = getBaseUrl(request);
  const stripe = new Stripe(stripeSecretKey);

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      submit_type: "donate",
      customer_email: donorEmail,
      billing_address_collection: "auto",
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amountCents,
            product_data: {
              name: `${campaign.teamName} season support`,
              description: impact
                ? `${impact.title} — ${impact.description}`
                : `${supportFocusLabel} for ${campaign.season}`,
              metadata: {
                campaignSlug: campaign.slug,
                supportFocus,
                impactId: impact?.id || "custom",
              },
            },
          },
        },
      ],
      success_url: `${baseUrl}/c/${campaign.slug}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/c/${campaign.slug}?checkout=cancelled`,
      metadata: {
        futurefundedSurface: "campaign-os-v1.2",
        campaignSlug: campaign.slug,
        campaignName: campaign.teamName,
        amountCents: String(amountCents),
        supportFocus,
        impactId: impact?.id || "custom",
        donorName,
        donorEmail: donorEmail || "",
        donorDisplayName,
        anonymous: String(anonymous),
      },
      payment_intent_data: {
        metadata: {
          futurefundedSurface: "campaign-os-v1.2",
          campaignSlug: campaign.slug,
          campaignName: campaign.teamName,
          amountCents: String(amountCents),
          supportFocus,
          impactId: impact?.id || "custom",
          donorName,
          donorEmail: donorEmail || "",
          donorDisplayName,
          anonymous: String(anonymous),
        },
      },
    });

    if (!session.url) {
      return jsonError("Stripe did not return a Checkout URL.", 502);
    }

    return NextResponse.json({
      ok: true,
      checkoutUrl: session.url,
      sessionId: session.id,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to create secure checkout session.";

    return jsonError(message, 500);
  }
}
