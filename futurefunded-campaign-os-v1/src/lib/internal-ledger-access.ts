export type InternalLedgerSearchParams = Record<
  string,
  string | string[] | undefined
>;

export type InternalLedgerAccessResult = {
  allowed: boolean;
  reason: string;
  isProduction: boolean;
  enabledInProduction: boolean;
  tokenConfigured: boolean;
  tokenRequired: boolean;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export function internalLedgerTokenFromSearchParams(
  searchParams?: InternalLedgerSearchParams,
) {
  return firstValue(searchParams?.token)?.trim() || "";
}

export function internalLedgerTokenQuery(
  searchParams?: InternalLedgerSearchParams,
) {
  const token = internalLedgerTokenFromSearchParams(searchParams);
  return token ? `&token=${encodeURIComponent(token)}` : "";
}

export function getInternalLedgerAccess(
  searchParams?: InternalLedgerSearchParams,
): InternalLedgerAccessResult {
  const isProduction = process.env.NODE_ENV === "production";
  const enabledInProduction =
    process.env.FUTUREFUNDED_INTERNAL_LEDGER_ENABLED === "1";
  const configuredToken =
    process.env.FUTUREFUNDED_INTERNAL_LEDGER_TOKEN?.trim() || "";
  const providedToken = internalLedgerTokenFromSearchParams(searchParams);

  if (!isProduction) {
    return {
      allowed: true,
      reason: "Local development access is enabled.",
      isProduction,
      enabledInProduction,
      tokenConfigured: Boolean(configuredToken),
      tokenRequired: false,
    };
  }

  if (!enabledInProduction) {
    return {
      allowed: false,
      reason:
        "Production internal ledger is disabled. Set FUTUREFUNDED_INTERNAL_LEDGER_ENABLED=1 only after access is protected.",
      isProduction,
      enabledInProduction,
      tokenConfigured: Boolean(configuredToken),
      tokenRequired: true,
    };
  }

  if (!configuredToken) {
    return {
      allowed: false,
      reason:
        "Production internal ledger token is missing. Set FUTUREFUNDED_INTERNAL_LEDGER_TOKEN.",
      isProduction,
      enabledInProduction,
      tokenConfigured: false,
      tokenRequired: true,
    };
  }

  if (providedToken !== configuredToken) {
    return {
      allowed: false,
      reason: "Missing or invalid internal ledger token.",
      isProduction,
      enabledInProduction,
      tokenConfigured: true,
      tokenRequired: true,
    };
  }

  return {
    allowed: true,
    reason: "Production token accepted.",
    isProduction,
    enabledInProduction,
    tokenConfigured: true,
    tokenRequired: true,
  };
}
