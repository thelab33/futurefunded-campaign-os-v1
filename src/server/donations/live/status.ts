
import "server-only";

import { cookies } from "next/headers";

import {
  liveCheckoutSettings,
} from "@/server/donations/live/config";

import {
  errorResponse,
  GiftError,
  json,
  ownsCookie,
  sameOrigin,
  uuid,
} from "@/server/donations/live/protocol";

import {
  giftStatus,
} from "@/server/donations/live/store";

import {
  liveAttemptSettings,
} from "@/server/donations/live/connected-runtime";

import {
  stripePaymentMode,
} from "@/server/donations/live/stripe";

import {
  configuredPaymentMode,
} from "@/server/donations/runtime-policy";

/**
 * FUTUREFUNDED
 * Canonical Donation Confirmation
 *
 * Supports local and hosted canonical gift ownership.
 *
 * Confirmation remains independent of authorization
 * to create new payment sessions.
 */

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

function confirmationUnavailable(): GiftError {
  return new GiftError(
    404,

    "confirmation_unavailable",

    "Open the confirmation page in the browser used for this checkout."
  );
}

export async function GET(
  request: Request
): Promise<Response> {
  try {
    const base =
      liveCheckoutSettings(false);

    if (!base) {
      throw new GiftError(
        503,

        "confirmation_unavailable",

        "Gift confirmation is temporarily unavailable."
      );
    }

    const mode =
      stripePaymentMode(base);

    if (
      mode !== configuredPaymentMode()
    ) {
      throw new GiftError(
        503,

        "confirmation_unavailable",

        "Gift confirmation is temporarily unavailable."
      );
    }

    sameOrigin(
      request,

      base.origin,

      false
    );

    const url =
      new URL(request.url);

    const slug =
      url.searchParams
        .get("campaign") ?? "";

    const id =
      url.searchParams
        .get("attempt") ?? "";

    if (
      !SLUG_PATTERN.test(slug) ||

      !uuid(id)
    ) {
      throw confirmationUnavailable();
    }

    const cookieName =
      base.origin.startsWith("https:")

        ? "__Host-ff_live_gift"

        : "ff_local_canonical_test_gift";

    const cookie =
      (await cookies())
        .get(cookieName)?.value;

    if (
      !ownsCookie(
        cookie,
        base,
        id
      )
    ) {
      throw confirmationUnavailable();
    }

    const settings =
      await liveAttemptSettings(
        base,
        slug,
        id
      );

    if (
      !settings ||

      stripePaymentMode(settings) !== mode ||

      settings.origin !== base.origin ||

      settings.databaseUrl !== base.databaseUrl ||

      !Object.hasOwn(settings.tenants, slug)
    ) {
      throw confirmationUnavailable();
    }

    const gift =
      await giftStatus(
        settings,
        slug,
        id
      );

    if (!gift) {
      throw confirmationUnavailable();
    }

    return json({
      ok: true,

      mode,

      gift,
    });

  } catch (error) {
    return errorResponse(error);
  }
}
