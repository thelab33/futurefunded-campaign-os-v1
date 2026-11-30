import "server-only";

import {
  createHash,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type InvitationToken = Readonly<{
  token: string;
  tokenHash: Buffer;
}>;

/**
 * Generate a cryptographically random invitation token.
 *
 * The raw token is for delivery to the recipient only.
 * Persist tokenHash, never token.
 */
export function createInvitationToken(): InvitationToken {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");

  return {
    token,
    tokenHash: createHash("sha256")
      .update(token, "utf8")
      .digest(),
  };
}

/**
 * Validate a submitted token against the stored digest.
 *
 * Expiry, invitation status, verified identity and
 * campaign membership must be checked separately
 * inside the invitation acceptance transaction.
 */
export function verifyInvitationToken(
  suppliedToken: unknown,
  storedHash: Uint8Array,
): boolean {
  if (
    typeof suppliedToken !== "string" ||
    !TOKEN_PATTERN.test(suppliedToken) ||
    storedHash.length !== 32
  ) {
    return false;
  }

  const suppliedHash = createHash("sha256")
    .update(suppliedToken, "utf8")
    .digest();

  return timingSafeEqual(
    suppliedHash,
    Buffer.from(storedHash),
  );
}

/**
 * Match invitation recipients to verified user email.
 * Must use the same normalization rule as membership.
 */
export function normalizeInvitationEmail(
  value: unknown,
): string | null {
  if (typeof value !== "string") return null;

  const normalized = value
    .trim()
    .normalize("NFC")
    .toLowerCase();

  if (
    normalized.length < 3 ||
    normalized.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
  ) {
    return null;
  }

  return normalized;
}
