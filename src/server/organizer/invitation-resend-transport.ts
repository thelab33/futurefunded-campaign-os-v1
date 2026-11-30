import "server-only";

import { Resend } from "resend";
import type { InvitationMail, InvitationMailTransport } from "./invitation-delivery-process";
import { normalizeInvitationEmail } from "./invitation-token";

/**
 * Development-only Resend adapter for the V1.5D5B injected transport.
 * This module does not initiate a send or start a queue worker on import.
 * It must never be called directly from a public route.
 */
const IDEMPOTENCY_KEY =
  /^ff-organizer-invite\/v1\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROVIDER_ID = /^[A-Za-z0-9_-]{1,128}$/;
const SUBJECT = "Invitation to FutureFunded Organizer Studio";
const INVITE_LINK =
  /http:\/\/127\.0\.0\.1:3355\/organizer\/invitations\/accept#token=[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/;

function assertDeliveryGate() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.FF_DEVELOPMENT_STUDIO !== "1" ||
    process.env.FF_DEV_INVITED_SIGNIN !== "1" ||
    process.env.FF_DEV_INVITATION_ISSUANCE !== "1" ||
    process.env.FF_DEV_INVITATION_DELIVERY !== "1" ||
    process.env.BETTER_AUTH_URL !== "http://127.0.0.1:3355" ||
    !process.env.RESEND_API_KEY ||
    !process.env.FF_M3_FROM_EMAIL ||
    !normalizeInvitationEmail(process.env.FF_DEV_INVITE_RECIPIENT_EMAIL)
  ) {
    throw new Error("Development invitation transport unavailable.");
  }
}

/**
 * Calling the factory does NOT send email. An explicit, separate
 * authenticated operator-owned delivery command must invoke send().
 * The configured test-recipient allowlist is checked at send time.
 */
export function createDevelopmentInvitationResendTransport(): InvitationMailTransport {
  assertDeliveryGate();
  const resend = new Resend(process.env.RESEND_API_KEY!);

  return {
    async send(message: InvitationMail): Promise<{ id: string }> {
      // Check again because environment configuration may change after
      // construction. This does not replace worker-side eligibility checks.
      assertDeliveryGate();
      const recipient = normalizeInvitationEmail(message?.to);
      const allowed = normalizeInvitationEmail(process.env.FF_DEV_INVITE_RECIPIENT_EMAIL);

      if (
        !recipient || recipient !== allowed ||
        message.subject !== SUBJECT ||
        typeof message.text !== "string" ||
        message.text.length > 8192 ||
        !INVITE_LINK.test(message.text) ||
        !IDEMPOTENCY_KEY.test(message.idempotencyKey)
      ) {
        throw new Error("Invitation mail request rejected.");
      }

      // Never log body, fragment URL, recipient, or provider error payload.
      // Network failures are ambiguous: V1.5D5B quarantines, never auto-retries.
      let response: Awaited<ReturnType<typeof resend.emails.send>>;
      try {
        response = await resend.emails.send(
          {
            from: process.env.FF_M3_FROM_EMAIL!,
            to: [recipient],
            subject: SUBJECT,
            text: message.text,
          },
          { idempotencyKey: message.idempotencyKey },
        );
      } catch {
        throw new Error("Invitation provider outcome uncertain.");
      }

      if (response.error || !response.data?.id ||
          !PROVIDER_ID.test(response.data.id)) {
        throw new Error("Invitation provider outcome uncertain.");
      }
      return { id: response.data.id };
    },
  };
}
