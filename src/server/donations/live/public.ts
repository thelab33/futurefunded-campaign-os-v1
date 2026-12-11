
import "server-only";

import type {
  PublicGivingDetails,
} from "@/domain/campaigns/payment-presentation";

/**
 * FUTUREFUNDED
 * Canonical Public Giving Information
 *
 * Public recipient identity, support contact and
 * legal policy information.
 *
 * Supports:
 *
 * - Production campaigns
 * - Stripe test mode
 * - Stripe live mode
 * - Tenant-specific public giving information
 * - Existing environment configuration
 *
 * Never expose Stripe credentials, database URLs,
 * webhook secrets or private organizer information.
 */

type PublicGivingProfile = {
  recipientName?: string;
  supportEmail?: string;
  privacyUrl?: string;
  termsUrl?: string;
};

const DEFAULT_PLATFORM_ORIGIN =
  "https://getfuturefunded.com";

const CAMPAIGN_SLUG_PATTERN =
  /^[a-z0-9][a-z0-9-]{1,79}$/;

const CONTROL_CHARACTERS =
  /[\u0000-\u001f\u007f]/u;

/**
 * Normalize public configuration values.
 */
function normalize(value: unknown): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

/**
 * Resolve the trusted public platform origin.
 *
 * Payment return URLs are validated separately
 * by the canonical payment configuration.
 */
function platformOrigin(): string | null {
  const configured =
    normalize(process.env.FF_PUBLIC_ORIGIN) ||
    normalize(process.env.FF_LIVE_CHECKOUT_ORIGIN) ||
    DEFAULT_PLATFORM_ORIGIN;

  try {
    const url = new URL(configured);

    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.port ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      url.origin !== DEFAULT_PLATFORM_ORIGIN
    ) {
      return null;
    }

    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Validate the public recipient identity.
 */
function validRecipientName(
  value: string
): boolean {
  return (
    value.length >= 2 &&
    value.length <= 140 &&
    !CONTROL_CHARACTERS.test(value)
  );
}

/**
 * Validate the public support email address.
 */
function validSupportEmail(
  value: string
): boolean {
  return (
    value.length > 0 &&
    value.length <= 254 &&
    !CONTROL_CHARACTERS.test(value) &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)
  );
}

/**
 * Validate a legal policy URL.
 *
 * Policy URLs must belong to the trusted public
 * FutureFunded platform.
 *
 * Campaign pages and application endpoints are
 * not substitutes for legal policy documents.
 */
function validPolicyUrl(
  value: string,
  origin: string
): boolean {
  try {
    const url = new URL(value);

    return (
      url.protocol === "https:" &&
      url.origin === origin &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname !== "/" &&
      url.pathname !== "/c" &&
      url.pathname !== "/api" &&
      !url.pathname.startsWith("/c/") &&
      !url.pathname.startsWith("/api/") &&
      !url.pathname.startsWith("/studio/") &&
      !url.pathname.startsWith("/checkout/")
    );
  } catch {
    return false;
  }
}

/**
 * Resolve optional tenant-specific public metadata.
 *
 * FF_PUBLIC_GIVING_TENANTS accepts a JSON object
 * keyed by campaign slug.
 *
 * Invalid configuration fails closed.
 */
function tenantProfile(
  slug?: string
): PublicGivingProfile | null {
  if (!slug) {
    return {};
  }

  if (!CAMPAIGN_SLUG_PATTERN.test(slug)) {
    return null;
  }

  const raw = normalize(
    process.env.FF_PUBLIC_GIVING_TENANTS
  );

  if (!raw) {
    return {};
  }

  try {
    const tenants: unknown = JSON.parse(raw);

    if (
      !tenants ||
      typeof tenants !== "object" ||
      Array.isArray(tenants)
    ) {
      return null;
    }

    const records = tenants as Record<
      string,
      unknown
    >;

    if (!Object.hasOwn(records, slug)) {
      // A configured tenant registry is authoritative.
      // Do not assign another organization's identity.
      return null;
    }

    const profile = records[slug];

    if (
      !profile ||
      typeof profile !== "object" ||
      Array.isArray(profile)
    ) {
      return null;
    }

    const value = profile as Record<
      string,
      unknown
    >;

    return {
      recipientName: normalize(
        value.recipientName
      ),
      supportEmail: normalize(
        value.supportEmail
      ),
      privacyUrl: normalize(
        value.privacyUrl
      ),
      termsUrl: normalize(
        value.termsUrl
      ),
    };
  } catch {
    return null;
  }
}

/**
 * Sanitized configuration diagnostics.
 *
 * Never print actual recipient metadata or
 * sensitive configuration values.
 */
function reportInvalid(
  reason: string
): null {
  if (
    process.env.NODE_ENV === "development" ||
    process.env.FF_PAYMENT_DIAGNOSTICS === "1"
  ) {
    console.warn(
      "[FutureFunded public giving]",
      reason
    );
  }

  return null;
}

/**
 * Resolve validated public giving metadata.
 *
 * The optional slug preserves compatibility with
 * existing publicGivingDetails() consumers while
 * enabling tenant-aware callers.
 *
 * Public metadata is not proof of Stripe account
 * ownership or authorization to collect payments.
 */
export function publicGivingDetails(
  slug?: string
): PublicGivingDetails | null {
  const origin = platformOrigin();

  if (!origin) {
    return reportInvalid(
      "public_origin_invalid"
    );
  }

  const tenant = tenantProfile(slug);

  if (!tenant) {
    return reportInvalid(
      "tenant_public_profile_invalid"
    );
  }

  const registryConfigured = Boolean(
    normalize(
      process.env.FF_PUBLIC_GIVING_TENANTS
    )
  );

  const tenantScoped =
    Boolean(slug) && registryConfigured;

  /**
   * Preserve the original environment contract.
   *
   * A tenant-specific profile must supply its own
   * recipient identity. Never borrow another
   * organization's recipient name.
   */
  const recipientName = tenantScoped
    ? normalize(tenant.recipientName)
    : normalize(
        process.env.FF_LIVE_RECIPIENT_NAME
      );

  /**
   * Support and legal information may be shared
   * platform-wide where appropriate.
   */
  const supportEmail =
    normalize(tenant.supportEmail) ||
    normalize(
      process.env.FF_PUBLIC_SUPPORT_EMAIL
    ) ||
    normalize(
      process.env.FF_LIVE_SUPPORT_EMAIL
    );

  const privacyUrl =
    normalize(tenant.privacyUrl) ||
    normalize(
      process.env.FF_PUBLIC_PRIVACY_URL
    ) ||
    normalize(
      process.env.FF_LIVE_PRIVACY_URL
    );

  const termsUrl =
    normalize(tenant.termsUrl) ||
    normalize(
      process.env.FF_PUBLIC_TERMS_URL
    ) ||
    normalize(
      process.env.FF_LIVE_TERMS_URL
    );

  if (!validRecipientName(recipientName)) {
    return reportInvalid(
      "recipient_name_missing_or_invalid"
    );
  }

  if (!validSupportEmail(supportEmail)) {
    return reportInvalid(
      "support_email_missing_or_invalid"
    );
  }

  if (!validPolicyUrl(privacyUrl, origin)) {
    return reportInvalid(
      "privacy_url_missing_or_invalid"
    );
  }

  if (!validPolicyUrl(termsUrl, origin)) {
    return reportInvalid(
      "terms_url_missing_or_invalid"
    );
  }

  if (privacyUrl === termsUrl) {
    return reportInvalid(
      "legal_policy_urls_not_distinct"
    );
  }

  return {
    recipientName,
    supportEmail,
    privacyUrl,
    termsUrl,
  };
}
