
import "server-only";

import {
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import type {
  Campaign,
} from "@/domain/campaigns/types";

import type {
  LiveCheckoutSettings,
} from "./config";

/**
 * FUTUREFUNDED
 * Canonical Payment Protocol
 *
 * Authoritative request validation, donor ownership,
 * contribution validation, Stripe webhook authentication
 * and financial API response contracts.
 *
 * Supports test and live provider events independently
 * of the application's hosting environment.
 *
 * Never accept unverified payment events or trust
 * financial identities supplied by the browser.
 */

/* ========================================================
   PROTOCOL CONSTANTS
   ======================================================== */

const MIN_AMOUNT_CENTS = 100;

const MAX_AMOUNT_CENTS = 1_000_000;

const SIGNATURE_TOLERANCE_SECONDS = 300;

const MAX_SIGNATURE_LENGTH = 2048;

const CAMPAIGN_SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const ACCOUNT_PATTERN =
  /^acct_[A-Za-z0-9]+$/;

const EVENT_PATTERN =
  /^evt_[A-Za-z0-9]+$/;

const UUID_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const CONTROL_CHARACTERS =
  /[\u0000-\u001f\u007f]/u;

/* ========================================================
   AUTHORITATIVE ERROR CONTRACT
   ======================================================== */

export class GiftError extends Error {
  constructor(
    public status: number,

    public code: string,

    message: string
  ) {
    super(message);

    this.name = "GiftError";
  }
}

/* ========================================================
   CRYPTOGRAPHIC IDENTITIES
   ======================================================== */

export function uuid(
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    UUID_PATTERN.test(value)
  );
}

export function hash(
  value: string
): string {
  return createHash("sha256")
    .update(value)
    .digest("hex");
}

/**
 * Preserve the existing recovery proof format.
 *
 * Changing the HMAC namespace or key interpretation
 * would invalidate previously issued recovery cookies.
 */
export function proof(
  settings: LiveCheckoutSettings,

  id: string
): string {
  return createHmac(
    "sha256",
    settings.secret
  )
    .update("gift-return:" + id)
    .digest("hex");
}

/**
 * Constant-time comparison for equal-length values.
 */
export function equal(
  a: string,

  b: string
): boolean {
  if (
    typeof a !== "string" ||
    typeof b !== "string"
  ) {
    return false;
  }

  const first = Buffer.from(a);

  const second = Buffer.from(b);

  return (
    first.length === second.length &&
    timingSafeEqual(first, second)
  );
}

/* ========================================================
   PRIVATE DONOR OWNERSHIP
   ======================================================== */

export function ownsCookie(
  value: string | undefined,

  settings: LiveCheckoutSettings,

  id: string
): boolean {
  if (
    !uuid(id) ||
    typeof value !== "string" ||
    value.length !== 101
  ) {
    return false;
  }

  const expected =
    id + "." + proof(settings, id);

  return equal(
    value,
    expected
  );
}

/* ========================================================
   BOUNDED REQUEST BODY
   ======================================================== */

/**
 * Read the exact raw request body.
 *
 * Stripe webhook verification requires the original
 * bytes before JSON parsing or transformation.
 *
 * Enforce body limits even when Content-Length
 * is absent or inaccurate.
 */
export async function boundedBody(
  request: Request,

  maximum: number
): Promise<Buffer> {
  if (
    !Number.isSafeInteger(maximum) ||
    maximum <= 0
  ) {
    throw new Error(
      "Invalid request body limit"
    );
  }

  const declaredLength =
    request.headers.get("content-length");

  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) {
      throw new GiftError(
        400,
        "invalid_request",
        "Invalid request length."
      );
    }

    const declared =
      Number(declaredLength);

    if (
      !Number.isSafeInteger(declared) ||
      declared > maximum
    ) {
      throw new GiftError(
        413,
        "request_too_large",
        "Request too large."
      );
    }
  }

  const reader =
    request.body?.getReader();

  if (!reader) {
    throw new GiftError(
      400,
      "invalid_json",
      "Missing request."
    );
  }

  const chunks: Uint8Array[] = [];

  let size = 0;

  try {
    while (true) {
      const part =
        await reader.read();

      if (part.done) {
        break;
      }

      size +=
        part.value.byteLength;

      if (size > maximum) {
        await reader
          .cancel()
          .catch(() => {});

        throw new GiftError(
          413,
          "request_too_large",
          "Request too large."
        );
      }

      chunks.push(part.value);
    }

    return Buffer.concat(
      chunks,
      size
    );

  } finally {
    reader.releaseLock();
  }
}

/* ========================================================
   TRUSTED REQUEST ORIGIN
   ======================================================== */

/**
 * Protect browser-originated financial operations.
 *
 * The expected origin must originate from trusted
 * server-side payment configuration.
 *
 * Never use an arbitrary incoming Host header.
 */
export function sameOrigin(
  request: Request,

  origin: string,

  required = true
): void {
  let trusted: URL;

  try {
    trusted = new URL(origin);
  } catch {
    throw new GiftError(
      503,
      "checkout_not_configured",
      "Checkout origin is not configured."
    );
  }

  if (
    trusted.origin !== origin ||
    trusted.username ||
    trusted.password ||
    trusted.search ||
    trusted.hash ||
    (
      trusted.protocol !== "https:" &&
      !(
        trusted.protocol === "http:" &&
        trusted.hostname === "127.0.0.1" &&
        Boolean(trusted.port)
      )
    )
  ) {
    throw new GiftError(
      503,
      "checkout_not_configured",
      "Checkout origin is not configured."
    );
  }

  const actual =
    request.headers.get("origin");

  const fetchSite =
    request.headers.get("sec-fetch-site");

  if (
    fetchSite === "cross-site" ||

    (
      required &&
      actual !== origin
    ) ||

    (
      !required &&
      actual !== null &&
      actual !== origin
    )
  ) {
    throw new GiftError(
      403,
      "origin_not_allowed",
      "Open checkout from the campaign page."
    );
  }
}

/* ========================================================
   DONATION REQUEST CONTRACT
   ======================================================== */

export type GiftInput = {
  campaignSlug: string;

  amountCents: number;

  purposeId: string;

  frequency: "one_time";

  donorName: string;

  donorEmail: string;

  anonymous: boolean;

  sourceRef: string;

  sourceChannel: string;

  requestToken: string;
};

const ALLOWED_GIFT_FIELDS =
  new Set([
    "campaignSlug",
    "amountCents",
    "purposeId",
    "frequency",
    "donorName",
    "donorEmail",
    "anonymous",
    "sourceRef",
    "sourceChannel",
    "requestToken",
  ]);

/* ========================================================
   DONOR INFORMATION VALIDATION
   ======================================================== */

function donorText(
  value: unknown,

  maximum: number,

  code: string
): string {
  if (
    typeof value !== "string" ||
    value.length > maximum ||
    CONTROL_CHARACTERS.test(value)
  ) {
    throw new GiftError(
      400,
      code,
      "Check your donor details."
    );
  }

  return value.trim();
}

function validEmail(
  email: string
): boolean {
  return (
    email.length <= 254 &&
    !CONTROL_CHARACTERS.test(email) &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(
      email
    )
  );
}

function attributionValue(
  value: unknown,

  fallback: string
): string {
  return (
    typeof value === "string" &&
    /^[a-z0-9_.:-]{1,80}$/i.test(value)
  )
    ? value
    : fallback;
}

/* ========================================================
   AUTHORITATIVE CONTRIBUTION VALIDATION
   ======================================================== */

export function validateGift(
  raw: unknown,

  campaign: Campaign
): GiftInput {
  if (
    !raw ||
    typeof raw !== "object" ||
    Array.isArray(raw)
  ) {
    throw new GiftError(
      400,
      "invalid_json",
      "Invalid checkout request."
    );
  }

  const data =
    raw as Record<string, unknown>;

  /**
   * Reject unexpected properties.
   *
   * Browser requests may not assign payment accounts,
   * recipient identities, database mappings or modes.
   */
  if (
    Object.keys(data).some(
      key =>
        !ALLOWED_GIFT_FIELDS.has(key)
    )
  ) {
    throw new GiftError(
      400,
      "invalid_request",
      "Unexpected checkout details."
    );
  }

  if (
    !CAMPAIGN_SLUG_PATTERN.test(
      campaign.slug
    ) ||

    data.campaignSlug !==
      campaign.slug ||

    !uuid(data.requestToken)
  ) {
    throw new GiftError(
      400,
      "invalid_request",
      "Reload the campaign and try again."
    );
  }

  /* ------------------------------------------------------
     Contribution amount
     ------------------------------------------------------ */

  if (
    typeof data.amountCents !== "number" ||
    !Number.isSafeInteger(
      data.amountCents
    )
  ) {
    throw new GiftError(
      400,
      "invalid_amount",
      "Enter a valid amount in cents."
    );
  }

  const amount = data.amountCents;

  if (amount < MIN_AMOUNT_CENTS) {
    throw new GiftError(
      400,
      "amount_below_minimum",
      "Enter a gift of at least $1."
    );
  }

  if (amount > MAX_AMOUNT_CENTS) {
    throw new GiftError(
      400,
      "amount_above_maximum",
      "Gifts are limited to $10,000."
    );
  }

  /* ------------------------------------------------------
     Contribution purpose and frequency
     ------------------------------------------------------ */

  if (
    data.frequency !== "one_time"
  ) {
    throw new GiftError(
      400,
      "frequency_not_allowed",
      "Only one-time gifts are available."
    );
  }

  if (
    data.purposeId !==
      "shared-season-fund"
  ) {
    throw new GiftError(
      400,
      "purpose_not_allowed",
      "Gifts support the shared season fund."
    );
  }

  /* ------------------------------------------------------
     Donor identity and contact
     ------------------------------------------------------ */

  const donorName = donorText(
    data.donorName,
    100,
    "invalid_name"
  );

  const donorEmail = donorText(
    data.donorEmail,
    254,
    "invalid_email"
  ).toLowerCase();

  if (
    donorEmail &&
    !validEmail(donorEmail)
  ) {
    throw new GiftError(
      400,
      "invalid_email",
      "Enter a valid email address or leave it blank."
    );
  }

  /* ------------------------------------------------------
     Donor recognition preference
     ------------------------------------------------------ */

  if (
    typeof data.anonymous !==
      "boolean"
  ) {
    throw new GiftError(
      400,
      "invalid_request",
      "Check your donor privacy selection."
    );
  }

  /**
   * Anonymous means public recognition is disabled.
   *
   * It does not necessarily mean the donor cannot
   * provide private contact information for receipts.
   *
   * Test donor-data policy is enforced by the
   * checkout execution handler.
   */

  return {
    campaignSlug:
      campaign.slug,

    amountCents:
      amount,

    purposeId:
      "shared-season-fund",

    frequency:
      "one_time",

    donorName,

    donorEmail,

    anonymous:
      data.anonymous,

    sourceRef:
      attributionValue(
        data.sourceRef,
        "campaign"
      ),

    sourceChannel:
      attributionValue(
        data.sourceChannel,
        "web"
      ),

    requestToken:
      data.requestToken.toLowerCase(),
  };
}

/* ========================================================
   STRIPE EVENT CONTRACT
   ======================================================== */

export type VerifiedStripeEvent = {
  id: string;

  type: string;

  livemode: boolean;

  account?: string;

  data: {
    object: Record<string, unknown> & {
      id: string;

      object?: string;

      metadata?: Record<string, string>;

      payment_intent?: string;

      charge?: string;
    };
  };
};

export type VerifiedConnectedEvent =
  VerifiedStripeEvent & {
    account: string;
  };

/* ========================================================
   STRIPE WEBHOOK SIGNATURE VALIDATION
   ======================================================== */

function invalidSignature(): GiftError {
  return new GiftError(
    400,
    "invalid_signature",
    "Invalid signature."
  );
}

function invalidEvent(): GiftError {
  return new GiftError(
    400,
    "invalid_event",
    "Invalid payment event account or mode."
  );
}

/**
 * Validate Stripe's signed timestamp and raw payload.
 *
 * Multiple v1 signatures are supported for webhook
 * secret rotation.
 *
 * Event account and livemode are verified after
 * cryptographic authentication succeeds.
 */
function parseSignedEvent(
  body: Buffer,

  signature: string | null,

  secret: string,

  now: number,

  connected: boolean,

  liveMode: boolean
): VerifiedStripeEvent {
  if (
    typeof secret !== "string" ||
    !/^whsec_[A-Za-z0-9]+$/.test(
      secret
    )
  ) {
    throw new GiftError(
      503,
      "webhook_not_configured",
      "Payment event verification is unavailable."
    );
  }

  if (
    typeof signature !== "string" ||
    signature.length === 0 ||
    signature.length >
      MAX_SIGNATURE_LENGTH ||
    !Number.isSafeInteger(now) ||
    now <= 0
  ) {
    throw invalidSignature();
  }

  const parts = signature
    .split(",")
    .map(
      value =>
        value.trim().split("=")
    );

  const timestamps = parts.filter(
    part => part[0] === "t"
  );

  const timestamp =
    timestamps[0]?.[1];

  if (
    timestamps.length !== 1 ||
    timestamps[0].length !== 2 ||
    !timestamp ||
    !/^\d{10,12}$/.test(
      timestamp
    )
  ) {
    throw invalidSignature();
  }

  const signedAt =
    Number(timestamp);

  if (
    !Number.isSafeInteger(
      signedAt
    ) ||

    Math.abs(now - signedAt) >
      SIGNATURE_TOLERANCE_SECONDS
  ) {
    throw invalidSignature();
  }

  const expected = createHmac(
    "sha256",
    secret
  )
    .update(timestamp + ".")
    .update(body)
    .digest("hex");

  const matchingSignature =
    parts.some(part => {
      const [key, value] = part;

      return (
        part.length === 2 &&
        key === "v1" &&
        /^[a-f0-9]{64}$/.test(
          value ?? ""
        ) &&
        equal(
          expected,
          value
        )
      );
    });

  if (!matchingSignature) {
    throw invalidSignature();
  }

  /* ------------------------------------------------------
     Parse only after authenticating the raw bytes.
     ------------------------------------------------------ */

  let parsed: unknown;

  try {
    parsed = JSON.parse(
      body.toString("utf8")
    );
  } catch {
    throw invalidEvent();
  }

  if (
    !parsed ||
    typeof parsed !== "object" ||
    Array.isArray(parsed)
  ) {
    throw invalidEvent();
  }

  const event =
    parsed as Record<string, unknown>;

  if (
    event.object !== "event" ||

    typeof event.id !== "string" ||

    !EVENT_PATTERN.test(event.id) ||

    event.livemode !== liveMode ||

    typeof event.type !== "string" ||

    !/^[a-z][a-z0-9_.]{1,127}$/.test(
      event.type
    )
  ) {
    throw invalidEvent();
  }

  /* ------------------------------------------------------
     Validate direct versus connected event scope.
     ------------------------------------------------------ */

  if (connected) {
    if (
      typeof event.account !==
        "string" ||

      !ACCOUNT_PATTERN.test(
        event.account
      )
    ) {
      throw invalidEvent();
    }

  } else if (
    event.account != null
  ) {
    throw invalidEvent();
  }

  /* ------------------------------------------------------
     Validate provider event object.
     ------------------------------------------------------ */

  if (
    !event.data ||
    typeof event.data !== "object" ||
    Array.isArray(event.data)
  ) {
    throw invalidEvent();
  }

  const data =
    event.data as Record<
      string,
      unknown
    >;

  if (
    !data.object ||
    typeof data.object !== "object" ||
    Array.isArray(data.object)
  ) {
    throw invalidEvent();
  }

  const object =
    data.object as Record<
      string,
      unknown
    >;

  if (
    typeof object.id !== "string" ||
    object.id.length === 0 ||
    object.id.length > 255 ||
    CONTROL_CHARACTERS.test(
      object.id
    )
  ) {
    throw invalidEvent();
  }

  if (
    object.object !== undefined &&
    typeof object.object !== "string"
  ) {
    throw invalidEvent();
  }

  if (
    object.metadata != null
  ) {
    if (
      typeof object.metadata !==
        "object" ||

      Array.isArray(
        object.metadata
      ) ||

      Object.values(
        object.metadata
      ).some(
        value =>
          typeof value !== "string"
      )
    ) {
      throw invalidEvent();
    }
  }

  /**
   * Normalize nullable provider relationships.
   * Unexpanded Stripe object IDs remain strings.
   *
   * Do not silently accept expanded objects where
   * downstream reconciliation expects an ID.
   */
  for (const field of [
    "payment_intent",
    "charge",
  ] as const) {
    const value = object[field];

    if (
      value != null &&
      typeof value !== "string"
    ) {
      throw invalidEvent();
    }
  }

  return {
    id: event.id,

    type: event.type,

    livemode: liveMode,

    ...(
      connected
        ? {
            account:
              event.account as string,
          }
        : {}
    ),

    data: {
      object: {
        ...object,

        id: object.id,

        object:
          typeof object.object === "string"
            ? object.object
            : undefined,

        metadata:
          object.metadata != null
            ? object.metadata as Record<
                string,
                string
              >
            : undefined,

        payment_intent:
          typeof object.payment_intent === "string"
            ? object.payment_intent
            : undefined,

        charge:
          typeof object.charge === "string"
            ? object.charge
            : undefined,
      },
    },
  };
}

/* ========================================================
   DIRECT STRIPE WEBHOOK EVENTS
   ======================================================== */

/**
 * Existing direct webhook signature preserved.
 *
 * The default live mode is retained for historical
 * callers. Test webhook handlers must explicitly
 * supply liveMode=false.
 */
export function signedEvent(
  body: Buffer,

  signature: string | null,

  secret: string,

  now = Math.floor(
    Date.now() / 1000
  ),

  liveMode = true
): VerifiedStripeEvent {
  return parseSignedEvent(
    body,
    signature,
    secret,
    now,
    false,
    liveMode
  );
}

/* ========================================================
   CONNECTED STRIPE WEBHOOK EVENTS
   ======================================================== */

/**
 * Stripe Connect event verification.
 *
 * Existing callers remain compatible.
 *
 * The new optional liveMode parameter allows
 * separately authorized connected test events.
 *
 * The webhook route and financial ledger must
 * independently enforce the selected mode.
 */
export function signedConnectedEvent(
  body: Buffer,

  signature: string | null,

  secret: string,

  now = Math.floor(
    Date.now() / 1000
  ),

  liveMode = true
): VerifiedConnectedEvent {
  const event = parseSignedEvent(
    body,
    signature,
    secret,
    now,
    true,
    liveMode
  );

  if (!event.account) {
    throw invalidEvent();
  }

  return {
    ...event,

    account: event.account,
  };
}

/* ========================================================
   CANONICAL API RESPONSE
   ======================================================== */

export function json(
  body: unknown,

  status = 200,

  headers: Record<string, string> = {}
): Response {
  const responseHeaders =
    new Headers(headers);

  responseHeaders.set(
    "Cache-Control",
    "no-store"
  );

  responseHeaders.set(
    "X-Content-Type-Options",
    "nosniff"
  );

  if (status === 429) {
    responseHeaders.set(
      "Retry-After",
      "3600"
    );
  }

  return Response.json(
    body,

    {
      status,

      headers:
        responseHeaders,
    }
  );
}

/* ========================================================
   SANITIZED ERROR RESPONSE
   ======================================================== */

export function errorResponse(
  error: unknown
): Response {
  if (error instanceof GiftError) {
    return json(
      {
        ok: false,

        error: {
          code:
            error.code,

          message:
            error.message,
        },
      },

      error.status
    );
  }

  /**
   * Never return raw exceptions to donors.
   *
   * Provider errors may contain confidential
   * financial or infrastructure information.
   */
  console.error(
    "[FutureFunded payments]",
    {
      reason:
        "donation_operation_failed",
    }
  );

  return json(
    {
      ok: false,

      error: {
        code:
          "checkout_unavailable",

        message:
          "Checkout is temporarily unavailable. Retry with the same details.",
      },
    },

    503
  );
}
