/**
 * Production organizer mail configuration.
 * Dedicated credentials take precedence.
 * Platform credentials require explicit reuse approval.
 * Never mix credentials from different configurations.
 */
export function productionOrganizerMail(
  env: NodeJS.ProcessEnv = process.env,
): { apiKey: string; from: string } | null {
  if (env.FF_PRODUCTION_ORGANIZER_MAIL_APPROVED !== "1") {
    return null;
  }

  const dedicatedKey = env.RESEND_API_KEY?.trim();
  const dedicatedFrom = env.FF_M3_FROM_EMAIL?.trim();

  const valid = (
    apiKey: string | undefined,
    from: string | undefined,
  ): apiKey is string => Boolean(
    apiKey &&
    /^re_[A-Za-z0-9_-]+$/.test(apiKey) &&
    from &&
    /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from)
  );

  if (dedicatedKey || dedicatedFrom) {
    return valid(dedicatedKey, dedicatedFrom)
      ? { apiKey: dedicatedKey, from: dedicatedFrom! }
      : null;
  }

  if (
    env.FF_PRODUCTION_ORGANIZER_PLATFORM_MAIL_REUSE
      !== "1"
  ) {
    return null;
  }

  const apiKey = env.FF_PLATFORM_MAIL_KEY?.trim();
  const from = env.FF_PLATFORM_MAIL_FROM?.trim();

  return valid(apiKey, from)
    ? { apiKey, from: from! }
    : null;
}
