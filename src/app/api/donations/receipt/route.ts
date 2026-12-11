
import { cookies } from "next/headers";

import {
  liveCheckoutSettings,
} from "@/server/donations/live/config";

import {
  boundedBody,
  GiftError,
  ownsCookie,
  sameOrigin,
  uuid,
} from "@/server/donations/live/protocol";

import {
  receiptRecord,
} from "@/server/donations/live/store";

import {
  stripeRequest,
  stripePaymentMode,
  verifyAccount,
} from "@/server/donations/live/stripe";

import {
  liveAttemptSettings,
} from "@/server/donations/live/connected-runtime";

import {
  configuredPaymentMode,
} from "@/server/donations/runtime-policy";

import {
  receiptEligible,
  verifiedReceiptURL,
} from "@/server/donations/receipt-policy";

import {
  issueReceiptRecovery,
  readReceiptRecovery,
} from "@/server/donations/receipt-recovery";

/**
 * FUTUREFUNDED
 * Canonical Private Receipt API
 *
 * Access to verified Stripe receipts requires:
 *
 * - Original browser ownership, or
 * - Valid signed receipt recovery code
 *
 * Financial records and provider receipts must
 * belong to the same registered campaign,
 * tenant, Stripe account and payment mode.
 *
 * Never expose unverified provider receipt URLs.
 */

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

export const revalidate = 0;

export const maxDuration = 60;

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

/* ========================================================
   PRIVATE API RESPONSES
   ======================================================== */

function reply(
  body: unknown,

  status = 200
): Response {
  return Response.json(
    body,

    {
      status,

      headers: {
        "Cache-Control":
          "private, no-store",

        "X-Content-Type-Options":
          "nosniff",

        "Referrer-Policy":
          "no-referrer",

        ...(
          status === 429
            ? {
                "Retry-After":
                  "3600",
              }
            : {}
        ),
      },
    }
  );
}

function denied(
  status = 404
): Response {
  const messages: Record<
    number,
    string
  > = {
    400:
      "Invalid receipt request.",

    403:
      "Open the receipt from your confirmation page.",

    413:
      "Receipt request is too large.",

    429:
      "Too many receipt requests. Try again later.",

    503:
      "Receipt access is temporarily unavailable. Try again or contact the organizer.",
  };

  return reply(
    {
      ok: false,

      error: {
        message:
          messages[status] ??

          "No verified receipt is available in this browser. Use the original checkout browser or contact the organizer.",
      },
    },

    status
  );
}

/* ========================================================
   RECEIPT REQUEST
   ======================================================== */

export async function POST(
  request: Request
): Promise<Response> {
  try {
    /* ----------------------------------------------------
       1. Canonical financial configuration
       ---------------------------------------------------- */

    const base =
      liveCheckoutSettings(false);

    if (!base) {
      return denied(503);
    }

    const mode =
      stripePaymentMode(base);

    if (
      mode !== configuredPaymentMode()
    ) {
      return denied(503);
    }

    /* ----------------------------------------------------
       2. Trusted request origin
       ---------------------------------------------------- */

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
      return denied(400);
    }

    /* ----------------------------------------------------
       3. Bounded private request
       ---------------------------------------------------- */

    let input: unknown;

    try {
      input = JSON.parse(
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

      return denied(400);
    }

    if (
      !input ||

      typeof input !== "object" ||

      Array.isArray(input)
    ) {
      return denied(400);
    }

    const fields =
      input as Record<
        string,
        unknown
      >;

    /* ----------------------------------------------------
       4. Resolve request authentication method
       ---------------------------------------------------- */

    const recovery =
      Object.hasOwn(
        fields,
        "recoveryCode"
      );

    const keys =
      Object.keys(fields);

    if (recovery) {
      if (keys.length !== 1) {
        return denied(400);
      }

    } else {
      if (
        keys.length !== 2 ||

        !Object.hasOwn(fields, "campaign") ||

        !Object.hasOwn(fields, "attempt")
      ) {
        return denied(400);
      }
    }

    /* ----------------------------------------------------
       5. Verify signed receipt recovery code
       ---------------------------------------------------- */

    const recovered =
      recovery

        ? readReceiptRecovery(
            base,
            mode,
            fields.recoveryCode
          )

        : null;

    if (
      recovery &&
      !recovered
    ) {
      return denied();
    }

    const {
      campaign,
      attempt,
    } = recovered ?? fields;

    if (
      typeof campaign !== "string" ||

      !SLUG_PATTERN.test(campaign) ||

      !uuid(attempt)
    ) {
      return denied(400);
    }

    /* ----------------------------------------------------
       6. Verify original browser ownership
       ---------------------------------------------------- */

    if (!recovery) {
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
          attempt
        )
      ) {
        return denied();
      }
    }

    /* ----------------------------------------------------
       7. Resolve authoritative transaction scope
       ---------------------------------------------------- */

    const settings =
      await liveAttemptSettings(
        base,
        campaign,
        attempt
      );

    if (
      !settings ||

      stripePaymentMode(settings) !== mode ||

      settings.origin !== base.origin ||

      settings.databaseUrl !== base.databaseUrl ||

      !Object.hasOwn(
        settings.tenants,
        campaign
      )
    ) {
      return denied();
    }

    /* ----------------------------------------------------
       8. Retrieve verified financial record
       ---------------------------------------------------- */

    const row =
      await receiptRecord(
        settings,
        campaign,
        attempt
      );

    if (
      !receiptEligible(row)
    ) {
      return denied();
    }

    /* ----------------------------------------------------
       9. Verify authoritative Stripe account
       ---------------------------------------------------- */

    await verifyAccount(
      settings
    );

    /* ----------------------------------------------------
       10. Retrieve Stripe charge
       ---------------------------------------------------- */

    const charge =
      await stripeRequest<unknown>(
        settings,

        "/v1/charges/" +

          encodeURIComponent(
            row.charge_id
          )
      );

    /* ----------------------------------------------------
       11. Validate provider receipt
       ---------------------------------------------------- */

    const receiptURL =
      verifiedReceiptURL(
        row,

        charge,

        mode === "live"
      );

    if (!receiptURL) {
      return denied(503);
    }

    /* ----------------------------------------------------
       12. Issue private receipt recovery proof
       ---------------------------------------------------- */

    return reply({
      ok: true,

      mode,

      receiptURL,

      ...(
        !recovery

          ? {
              recoveryCode:
                issueReceiptRecovery(
                  base,

                  mode,

                  campaign,

                  attempt
                ),
            }

          : {}
      ),
    });

  } catch (error) {
    if (error instanceof GiftError) {
      return denied(
        [
          400,
          403,
          404,
          413,
          429,
        ].includes(error.status)

          ? error.status

          : 503
      );
    }

    console.error(
      "[FutureFunded receipt]",

      {
        reason:
          "receipt_access_failed",
      }
    );

    return denied(503);
  }
}
