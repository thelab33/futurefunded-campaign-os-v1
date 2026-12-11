
import { cookies } from "next/headers";

import {
  liveCheckoutSettings,
} from "@/server/donations/live/config";

import {
  boundedBody,
  GiftError,
  json,
  ownsCookie,
  sameOrigin,
  uuid,
} from "@/server/donations/live/protocol";

import {
  giftStatus,
  liveCheckoutContext,
} from "@/server/donations/live/store";

import {
  stripePaymentMode,
  checkoutURL,
} from "@/server/donations/live/stripe";

import {
  liveAttemptSettings,
} from "@/server/donations/live/connected-runtime";

import {
  testPaymentsEnabled,
  livePaymentsEnabled,
  configuredPaymentMode,
} from "@/server/donations/runtime-policy";

/**
 * FUTUREFUNDED
 * Canonical Checkout Recovery API
 *
 * Recover existing, privately owned financial attempts.
 *
 * No legacy engine dispatch.
 * No synthetic campaign routing.
 * No creation of duplicate payment sessions.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

function recoveryError(
  error: unknown
): Response {
  if (error instanceof GiftError) {
    return json(
      {
        ok: false,

        error: {
          code: error.code,
          message: error.message,
        },
      },

      error.status
    );
  }

  return json(
    {
      ok: false,

      error: {
        code: "recovery_unavailable",

        message:
          "The earlier checkout could not be checked. Retry before starting another gift.",
      },
    },

    503
  );
}

function unavailable(): GiftError {
  return new GiftError(
    503,

    "recovery_unavailable",

    "Checkout recovery is temporarily unavailable."
  );
}

function confirmationUnavailable(): GiftError {
  return new GiftError(
    404,

    "confirmation_unavailable",

    "Use the browser that started this checkout."
  );
}

function validCampaign(
  slug: unknown
): slug is string {
  return (
    typeof slug === "string" &&
    SLUG_PATTERN.test(slug)
  );
}

/**
 * Resolve the browser's privately owned attempt.
 *
 * Ownership must be verified before querying
 * financial transaction records.
 */
async function ownedAttempt(
  request: Request,

  slug: string,

  requiredOrigin: boolean
) {
  if (!validCampaign(slug)) {
    throw confirmationUnavailable();
  }

  const base =
    liveCheckoutSettings(false);

  if (!base) {
    throw unavailable();
  }

  const mode =
    stripePaymentMode(base);

  if (
    mode !== configuredPaymentMode()
  ) {
    throw unavailable();
  }

  sameOrigin(
    request,
    base.origin,
    requiredOrigin
  );

  const cookieName =
    base.origin.startsWith("https:")

      ? "__Host-ff_live_gift"

      : "ff_local_canonical_test_gift";

  const cookie =
    (await cookies())
      .get(cookieName)?.value;

  const id =
    cookie?.split(".")[0] ?? "";

  if (
    !uuid(id) ||
    !ownsCookie(cookie, base, id)
  ) {
    return {
      mode,
      gift: null,
    };
  }

  const settings =
    await liveAttemptSettings(
      base,
      slug,
      id
    );

  if (!settings) {
    return {
      mode,
      gift: null,
    };
  }

  if (
    stripePaymentMode(settings) !== mode ||

    settings.origin !== base.origin ||

    settings.databaseUrl !== base.databaseUrl ||

    !Object.hasOwn(settings.tenants, slug)
  ) {
    throw unavailable();
  }

  const gift =
    await giftStatus(
      settings,
      slug,
      id
    );

  return {
    mode,
    gift,
  };
}

/**
 * GET
 *
 * Read-only recovery of an existing owned attempt.
 *
 * Does not create Stripe Checkout Sessions.
 */
export async function GET(
  request: Request
): Promise<Response> {
  try {
    const slug =
      new URL(request.url)
        .searchParams
        .get("campaign") ?? "";

    const mode =
      configuredPaymentMode();

    if (
      mode === null ||
      !liveCheckoutSettings(false)
    ) {
      return json({
        ok: true,

        mode: mode ?? "preview",

        available: false,

        gift: null,
      });
    }

    const result =
      await ownedAttempt(
        request,
        slug,
        false
      );

    return json({
      ok: true,

      mode: result.mode,

      available: true,

      gift: result.gift,
    });

  } catch (error) {
    return recoveryError(error);
  }
}

/**
 * POST
 *
 * Resume an existing owned checkout session,
 * or return to its existing confirmation page.
 *
 * Never create another payment session from
 * an ambiguous or incomplete historical attempt.
 */
export async function POST(
  request: Request
): Promise<Response> {
  try {
    const base =
      liveCheckoutSettings(false);

    if (!base) {
      throw unavailable();
    }

    sameOrigin(
      request,
      base.origin
    );

    const contentType =
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase();

    if (
      contentType !== "application/json"
    ) {
      throw new GiftError(
        415,

        "invalid_json",

        "Use the campaign checkout."
      );
    }

    let raw: unknown;

    try {
      raw = JSON.parse(
        (
          await boundedBody(
            request,
            1024
          )
        ).toString("utf8")
      );

    } catch (error) {
      if (error instanceof GiftError) {
        throw error;
      }

      throw new GiftError(
        400,

        "invalid_json",

        "Invalid recovery request."
      );
    }

    if (
      !raw ||
      typeof raw !== "object" ||
      Array.isArray(raw)
    ) {
      throw confirmationUnavailable();
    }

    const fields =
      raw as Record<string, unknown>;

    if (
      Object.keys(fields).length !== 1 ||

      !validCampaign(
        fields.campaignSlug
      )
    ) {
      throw new GiftError(
        400,

        "invalid_request",

        "Invalid recovery request."
      );
    }

    const slug =
      fields.campaignSlug;

    const result =
      await ownedAttempt(
        request,
        slug,
        true
      );

    const gift =
      result.gift;

    if (!gift) {
      throw confirmationUnavailable();
    }

    const returnUrl =
      `/c/${slug}/gift?` +

      new URLSearchParams({
        attempt: gift.id,

        state: "returned",
      }).toString();

    /**
     * Finished or expired attempts return to
     * their existing financial confirmation.
     */
    if (
      gift.state !== "pending"
    ) {
      return json({
        ok: true,

        mode: result.mode,

        checkout: {
          attemptId: gift.id,
          returnUrl,
        },
      });
    }

    const enabled =
      result.mode === "test"

        ? testPaymentsEnabled()

        : livePaymentsEnabled();

    /**
     * Existing payment records remain readable.
     * Resuming payment requires current authorization.
     */
    if (
      enabled &&
      checkoutURL(gift.resumeURL)
    ) {
      const context =
        await liveCheckoutContext(slug);

      if (context.ready) {
        return json({
          ok: true,

          mode: result.mode,

          checkout: {
            attemptId: gift.id,

            url: gift.resumeURL,
          },
        });
      }
    }

    /**
     * An unresolved attempt must be verified
     * before a donor starts another contribution.
     */
    return json({
      ok: true,

      mode: result.mode,

      checkout: {
        attemptId: gift.id,
        returnUrl,
      },
    });

  } catch (error) {
    return recoveryError(error);
  }
}
