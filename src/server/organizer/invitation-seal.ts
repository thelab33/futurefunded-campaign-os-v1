import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type SealedInvitationToken = Readonly<{
  nonce: Buffer;
  ciphertext: Buffer;
  tag: Buffer;
}>;

function assertKey(key: Uint8Array): Buffer {
  if (!key || key.byteLength !== 32) {
    throw new Error("Invalid invitation sealing key.");
  }

  return Buffer.from(key);
}

function assertId(invitationId: string): void {
  if (
    typeof invitationId !== "string" ||
    !UUID_PATTERN.test(invitationId)
  ) {
    throw new Error("Invalid invitation identifier.");
  }
}

function aad(invitationId: string): Buffer {
  return Buffer.from(
    `futurefunded:invitation:v1:${invitationId}`,
    "utf8",
  );
}

/**
 * Dedicated invitation encryption key.
 * Must be independent of Better Auth and Stripe secrets.
 *
 * Do not log, commit or expose this key.
 */
export function readInvitationSealingKey(): Buffer {
  const value =
    process.env.VERCEL_ENV === "production" ? process.env.FF_PRODUCTION_INVITATION_SEAL_KEY_HEX : process.env.NODE_ENV === "production" ? process.env.FF_HOSTED_INVITATION_SEAL_KEY_HEX : process.env.FF_DEV_INVITATION_SEAL_KEY_HEX;

  if (
    !value ||
    !/^[0-9a-fA-F]{64}$/.test(value)
  ) {
    throw new Error(
      "Invitation sealing key not configured."
    );
  }

  return Buffer.from(value, "hex");
}

/**
 * AES-256-GCM authenticated encryption.
 * The invitation ID is bound to the ciphertext.
 */
export function sealInvitationToken(
  token: string,
  invitationId: string,
  key: Uint8Array,
): SealedInvitationToken {
  assertId(invitationId);

  if (
    typeof token !== "string" ||
    !TOKEN_PATTERN.test(token)
  ) {
    throw new Error("Invalid invitation token.");
  }

  const nonce = randomBytes(12);

  const cipher = createCipheriv(
    "aes-256-gcm",
    assertKey(key),
    nonce,
  );

  cipher.setAAD(aad(invitationId));

  const ciphertext = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  return {
    nonce,
    ciphertext,
    tag: cipher.getAuthTag(),
  };
}

/**
 * Intended only for the authorized delivery worker.
 * Never return the decrypted token in an API response.
 */
export function openInvitationToken(
  sealed: SealedInvitationToken,
  invitationId: string,
  key: Uint8Array,
): string {
  assertId(invitationId);

  if (
    !sealed ||
    sealed.nonce?.byteLength !== 12 ||
    sealed.tag?.byteLength !== 16 ||
    sealed.ciphertext?.byteLength !== 43
  ) {
    throw new Error(
      "Invalid sealed invitation envelope."
    );
  }

  const decipher = createDecipheriv(
    "aes-256-gcm",
    assertKey(key),
    Buffer.from(sealed.nonce),
  );

  decipher.setAAD(aad(invitationId));
  decipher.setAuthTag(Buffer.from(sealed.tag));

  const token = Buffer.concat([
    decipher.update(Buffer.from(sealed.ciphertext)),
    decipher.final(),
  ]).toString("utf8");

  if (!TOKEN_PATTERN.test(token)) {
    throw new Error(
      "Invalid decrypted invitation token."
    );
  }

  return token;
}
