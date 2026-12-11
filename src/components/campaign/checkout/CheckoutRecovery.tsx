
"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import styles from "./DonationForm.module.css";

/**
 * FUTUREFUNDED
 * Canonical Checkout Recovery
 *
 * Shared recovery experience for Stripe test
 * and authorized live payments.
 *
 * All recovery operations use the canonical
 * donation recovery API.
 *
 * Never create another contribution while an
 * existing transaction remains unresolved.
 */

type PaymentMode = "test" | "live";

type GiftState =
  | "pending"
  | "paid"
  | "expired"
  | "failed"
  | "refunded"
  | "disputed";

type Gift = {
  id: string;
  campaign: string;
  state: GiftState;
  amountCents: number;
  verified: boolean;
  resumeURL: string | null;
};

type CheckoutRecoveryProps = {
  slug: string;
  mode: PaymentMode;
  onReady: (ready: boolean) => void;
};

type RecoveryResponse = {
  ok?: boolean;
  mode?: unknown;
  available?: boolean;
  gift?: unknown;
  error?: {
    code?: string;
    message?: string;
  };
  checkout?: {
    attemptId?: unknown;
    returnUrl?: unknown;
    url?: unknown;
  };
};

const UUID_PATTERN =
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const STATES = new Set<string>([
  "pending",
  "paid",
  "expired",
  "failed",
  "refunded",
  "disputed",
]);

const VERIFIED_STATES = new Set<string>([
  "paid",
  "refunded",
  "disputed",
]);

const READ_TIMEOUT_MS = 15_000;
const RECOVERY_TIMEOUT_MS = 55_000;

/* ========================================================
   TRUSTED PROVIDER DESTINATION
   ======================================================== */

function safeResume(
  value: unknown
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  try {
    const url = new URL(value);

    if (
      url.protocol !== "https:" ||
      url.hostname !== "checkout.stripe.com" ||
      url.port ||
      url.username ||
      url.password
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

/* ========================================================
   RECOVERED FINANCIAL RECORD VALIDATION
   ======================================================== */

export function validRecoveredGift(
  value: unknown,
  slug: string
): value is Gift {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    !SLUG_PATTERN.test(slug)
  ) {
    return false;
  }

  const gift = value as Record<string, unknown>;

  if (
    typeof gift.id !== "string" ||
    !UUID_PATTERN.test(gift.id) ||
    gift.campaign !== slug ||
    typeof gift.state !== "string" ||
    !STATES.has(gift.state) ||
    typeof gift.amountCents !== "number" ||
    !Number.isSafeInteger(gift.amountCents) ||
    gift.amountCents < 100 ||
    gift.amountCents > 1_000_000 ||
    typeof gift.verified !== "boolean"
  ) {
    return false;
  }

  if (
    VERIFIED_STATES.has(gift.state) &&
    gift.verified !== true
  ) {
    return false;
  }

  if (
    gift.resumeURL !== null &&
    safeResume(gift.resumeURL) === null
  ) {
    return false;
  }

  return true;
}

/* ========================================================
   PRIVATE CONFIRMATION DESTINATION
   ======================================================== */

function confirmationPath(
  slug: string,
  attemptId: string
): string {
  return (
    `/c/${encodeURIComponent(slug)}/gift?` +
    new URLSearchParams({
      attempt: attemptId,
      state: "returned",
    }).toString()
  );
}

function safeConfirmation(
  value: unknown,
  slug: string,
  attemptId: string
): string | null {
  if (
    typeof value !== "string" ||
    !SLUG_PATTERN.test(slug) ||
    !UUID_PATTERN.test(attemptId)
  ) {
    return null;
  }

  try {
    const url = new URL(
      value,
      window.location.origin
    );

    if (
      url.origin !== window.location.origin ||
      url.pathname !== `/c/${slug}/gift` ||
      url.username ||
      url.password ||
      url.searchParams.get("attempt") !== attemptId
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
}

/* ========================================================
   CUSTOMER-FACING FINANCIAL STATUS
   ======================================================== */

function giftStatusCopy(
  gift: Gift,
  mode: PaymentMode
): {
  title: string;
  description: string;
} {
  const test = mode === "test";

  const amount = new Intl.NumberFormat(
    "en-US",
    {
      style: "currency",
      currency: "USD",
    }
  ).format(gift.amountCents / 100);

  switch (gift.state) {
    case "pending":
      return {
        title: `Your earlier ${amount} ${test ? "test checkout" : "checkout"} is still pending.`,
        description:
          "Resume your existing checkout or check its confirmation before starting another contribution.",
      };

    case "paid":
      return {
        title: `Your earlier ${amount} ${test ? "test gift" : "gift"} was recorded.`,
        description:
          "View your contribution confirmation and receipt, or explicitly choose to make another gift.",
      };

    case "expired":
      return {
        title: "Your earlier checkout has expired.",
        description:
          "You can review its final status or choose to start another contribution.",
      };

    case "failed":
      return {
        title: "Your earlier checkout was unsuccessful.",
        description:
          "Review its confirmation before choosing to start another contribution.",
      };

    case "refunded":
      return {
        title: "Your earlier contribution was refunded.",
        description:
          "Review the existing confirmation for its verified financial status.",
      };

    case "disputed":
      return {
        title: "Your earlier payment is under review.",
        description:
          "Check the existing confirmation or contact the organizer before making another contribution.",
      };
  }
}

/* ========================================================
   CANONICAL CHECKOUT RECOVERY
   ======================================================== */

export function CheckoutRecovery({
  slug,
  mode,
  onReady,
}: CheckoutRecoveryProps) {
  const [gift, setGift] =
    useState<Gift | null>(null);

  const [checking, setChecking] =
    useState(true);

  const [error, setError] =
    useState(false);

  const [refresh, setRefresh] =
    useState(0);

  const [acknowledged, setAcknowledged] =
    useState(false);

  const [retrying, setRetrying] =
    useState(false);

  const [redirecting, setRedirecting] =
    useState(false);

  const [retryError, setRetryError] =
    useState("");

  const retryLock = useRef(false);

  const recoveryController =
    useRef<AbortController | null>(null);

  const [requestIdentity, setRequestIdentity] = useState(() => ({ slug, mode, onReady, refresh }));
  if (requestIdentity.slug !== slug || requestIdentity.mode !== mode ||
      requestIdentity.onReady !== onReady || requestIdentity.refresh !== refresh) {
    setRequestIdentity({ slug, mode, onReady, refresh });
    setChecking(true);
    setError(false);
    setGift(null);
    setAcknowledged(false);
    setRetrying(false);
    setRedirecting(false);
    setRetryError("");
  }

  const test = mode === "test";

  /* ------------------------------------------------------
     1. Verify existing browser-owned transactions
     ------------------------------------------------------ */

  useEffect(() => {
    const controller = new AbortController();

    let stopped = false;

    onReady(false);

    recoveryController.current?.abort();
    recoveryController.current = null;

    retryLock.current = false;



    async function readRecovery() {
      try {
        if (!SLUG_PATTERN.test(slug)) {
          throw new Error("Invalid campaign");
        }

        const query = new URLSearchParams({
          campaign: slug,
        });

        const response = await fetch(
          `/api/donations/recovery?${query.toString()}`,
          {
            method: "GET",
            cache: "no-store",
            credentials: "same-origin",
            headers: {
              Accept: "application/json",
            },
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(READ_TIMEOUT_MS),
            ]),
          }
        );

        const result: RecoveryResponse =
          await response.json();

        if (stopped) {
          return;
        }

        if (
          !response.ok ||
          !result ||
          result.ok !== true ||
          result.mode !== mode ||
          result.available !== true
        ) {
          throw new Error("Recovery unavailable");
        }

        const recovered = result.gift;

        if (
          recovered !== null &&
          !validRecoveredGift(recovered, slug)
        ) {
          throw new Error(
            "Invalid recovered contribution"
          );
        }

        setGift(recovered);

        /**
         * New checkout is enabled automatically
         * only when no owned transaction exists.
         */

        onReady(recovered === null);

      } catch {
        if (!stopped) {
          setError(true);
          onReady(false);
        }
      } finally {
        if (!stopped) {
          setChecking(false);
        }
      }
    }

    void readRecovery();

    return () => {
      stopped = true;
      controller.abort();

      recoveryController.current?.abort();
      recoveryController.current = null;
    };
  }, [slug, mode, onReady, refresh]);

  /* ------------------------------------------------------
     2. Refresh private checkout status
     ------------------------------------------------------ */

  function refreshRecovery(): void {
    if (
      retryLock.current ||
      redirecting
    ) {
      return;
    }

    onReady(false);

    setChecking(true);
    setError(false);
    setAcknowledged(false);
    setRetryError("");

    setRefresh(value => value + 1);
  }

  /* ------------------------------------------------------
     3. Resume an existing canonical transaction
     ------------------------------------------------------ */

  async function retryExisting(): Promise<void> {
    if (
      retryLock.current ||
      redirecting ||
      checking ||
      !gift ||
      gift.state !== "pending" ||
      !validRecoveredGift(gift, slug)
    ) {
      return;
    }

    const attemptId = gift.id;

    const controller = new AbortController();

    recoveryController.current?.abort();
    recoveryController.current = controller;

    retryLock.current = true;

    onReady(false);

    setRetrying(true);
    setRetryError("");

    let navigating = false;

    try {
      /**
       * Both test and live recovery use the
       * same server-side authorization checks.
       *
       * Never navigate directly to a stored
       * checkout URL without reauthorization.
       */

      const response = await fetch(
        "/api/donations/recovery",
        {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            campaignSlug: slug,
          }),
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(
              RECOVERY_TIMEOUT_MS
            ),
          ]),
        }
      );

      const result: RecoveryResponse =
        await response.json();

      if (controller.signal.aborted) {
        return;
      }

      if (
        !response.ok ||
        !result ||
        result.ok !== true ||
        result.mode !== mode ||
        !result.checkout ||
        result.checkout.attemptId !== attemptId
      ) {
        throw new Error(
          typeof result?.error?.message === "string"
            ? result.error.message
            : "Your earlier checkout could not be resumed. Check its confirmation before retrying."
        );
      }

      /* -----------------------------------------------
         4. Recover an existing confirmation
         ----------------------------------------------- */

      if (
        typeof result.checkout.returnUrl ===
        "string"
      ) {
        const destination = safeConfirmation(
          result.checkout.returnUrl,
          slug,
          attemptId
        );

        if (!destination) {
          throw new Error(
            "The confirmation destination could not be verified."
          );
        }

        setRedirecting(true);

        window.location.assign(destination);

        navigating = true;

        return;
      }

      /* -----------------------------------------------
         5. Resume authorized Stripe Checkout
         ----------------------------------------------- */

      const destination = safeResume(
        result.checkout.url
      );

      if (!destination) {
        throw new Error(
          "The secure checkout destination could not be verified."
        );
      }

      setRedirecting(true);

      window.location.assign(destination);

      navigating = true;

    } catch (failure) {
      if (controller.signal.aborted) {
        return;
      }

      setRedirecting(false);

      if (
        failure instanceof DOMException &&
        (
          failure.name === "TimeoutError" ||
          failure.name === "AbortError"
        )
      ) {
        setRetryError(
          "Recovery is taking longer than expected. Check the existing contribution before starting another gift."
        );

      } else {
        setRetryError(
          failure instanceof Error
            ? failure.message
            : "Checkout recovery is temporarily unavailable."
        );
      }

    } finally {
      if (
        !navigating &&
        recoveryController.current === controller
      ) {
        retryLock.current = false;
        recoveryController.current = null;
        setRetrying(false);
      }
    }
  }

  /* ------------------------------------------------------
     6. Explicit authorization for another contribution
     ------------------------------------------------------ */

  function acknowledgeExistingGift(): void {
    if (
      !gift ||
      checking ||
      error ||
      retryLock.current ||
      redirecting
    ) {
      return;
    }

    /**
     * Pending and disputed transactions must
     * be resolved before another gift is started.
     */

    if (
      gift.state === "pending" ||
      gift.state === "disputed"
    ) {
      return;
    }

    if (
      VERIFIED_STATES.has(gift.state) &&
      !gift.verified
    ) {
      return;
    }

    setAcknowledged(true);
    onReady(true);
  }

  /* ------------------------------------------------------
     7. Checking existing contribution
     ------------------------------------------------------ */

  if (checking) {
    return (
      <p
        className={styles.note}
        role="status"
      >
        Checking for an earlier{" "}
        {test ? "test checkout" : "checkout"}…
      </p>
    );
  }

  /* ------------------------------------------------------
     8. Recovery unavailable
     ------------------------------------------------------ */

  if (error) {
    return (
      <div
        className={styles.readiness}
        role="status"
      >
        <div>
          <strong>
            We couldn’t check your earlier checkout.
          </strong>

          <p>
            Retry this check before starting another
            contribution.
          </p>

          <button
            type="button"
            className={styles.back}
            onClick={refreshRecovery}
          >
            Retry checkout check
          </button>
        </div>
      </div>
    );
  }

  /* ------------------------------------------------------
     9. No unresolved existing transaction
     ------------------------------------------------------ */

  if (!gift || acknowledged) {
    return null;
  }

  /* ------------------------------------------------------
     10. Render existing contribution status
     ------------------------------------------------------ */

  const pending = gift.state === "pending";

  const disputed = gift.state === "disputed";

  const transactionBusy =
    retrying || redirecting;

  const copy = giftStatusCopy(gift, mode);

  const existingConfirmation =
    confirmationPath(slug, gift.id);

  return (
    <div
      className={styles.readiness}
      role="status"
      aria-busy={transactionBusy}
    >
      <div>
        <strong>
          {copy.title}
        </strong>

        <p>
          {copy.description}

          {test &&
            " No real money is collected in test mode."}
        </p>

        {pending && (
          <p>
            <button
              type="button"
              className={styles.back}
              disabled={transactionBusy}
              onClick={() => {
                void retryExisting();
              }}
            >
              {redirecting
                ? "Opening secure checkout…"
                : retrying
                  ? "Checking earlier contribution…"
                  : gift.resumeURL
                    ? `Resume ${test ? "test checkout" : "checkout"} →`
                    : "Check and recover earlier checkout"}
            </button>
          </p>
        )}

        {retryError && (
          <p
            role="alert"
            className={styles.error}
          >
            {retryError}
          </p>
        )}

        {!transactionBusy && (
          <p>
            <a
              className={styles.back}
              href={existingConfirmation}
            >
              View {test ? "test confirmation" : "confirmation"} →
            </a>
          </p>
        )}

        {(pending || disputed) &&
          !transactionBusy && (
            <p>
              <button
                type="button"
                className={styles.back}
                onClick={refreshRecovery}
              >
                Refresh payment status
              </button>
            </p>
          )}

        {!pending &&
          !disputed &&
          !transactionBusy && (
            <button
              type="button"
              className={styles.back}
              onClick={acknowledgeExistingGift}
            >
              Make another {test ? "test gift" : "gift"}
            </button>
          )}
      </div>
    </div>
  );
}
