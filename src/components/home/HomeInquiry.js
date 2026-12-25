"use client";
import { useEffect, useRef, useState } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])"
].join(",");

/**
 * Traps Tab / Shift+Tab focus inside a modal <dialog> element.
 */
export function containHomeDialogFocus(event) {
  if (event.key !== "Tab") return;
  const dialog = event.currentTarget;
  if (!(dialog instanceof HTMLElement)) return;

  const focusables = Array.from(dialog.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    el => el instanceof HTMLElement && el.offsetParent !== null
  );
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || !dialog.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !dialog.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Accessible native <dialog> wrapper for homepage inquiry and preview modals.
 */
export function HomeDialog({ open, onClose, labelledBy, className = "", children }) {
  const ref = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open) {
      triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!dialog.open) dialog.showModal();
      const firstTarget = dialog.querySelector(FOCUSABLE_SELECTOR);
      if (firstTarget instanceof HTMLElement) {
        firstTarget.focus({ preventScroll: true });
      }
    } else if (dialog.open) {
      dialog.close();
      if (triggerRef.current?.isConnected) {
        triggerRef.current.focus({ preventScroll: true });
      }
      triggerRef.current = null;
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={labelledBy}
      aria-modal="true"
      onCancel={event => {
        event.preventDefault();
        onClose?.();
      }}
      onKeyDown={containHomeDialogFocus}
    >
      {children}
    </dialog>
  );
}

/**
 * Lightweight client-side walkthrough / inquiry form (no external network submission).
 */
export function HomeInquiry({ topic = "Walkthrough request", availability, onClose }) {
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const liveMode = Boolean(availability?.available);

  function handleSubmit(event) {
    event.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p>
        <strong>Topic:</strong> {topic}
      </p>
      {!liveMode && (
        <p role="note">
          Preview mode: inquiries are not transmitted or stored. Use{" "}
          <a href="mailto:support@getfuturefunded.com">support@getfuturefunded.com</a> for direct outreach.
        </p>
      )}

      <label>
        Your name
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Jordan Lee"
          autoComplete="name"
        />
      </label>

      <label>
        Organization
        <input
          type="text"
          value={organization}
          onChange={e => setOrganization(e.target.value)}
          placeholder="Connect ATX Elite"
          autoComplete="organization"
        />
      </label>

      <label>
        Work or organizer email
        <input
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="organizer@example.org"
          autoComplete="email"
        />
      </label>

      <label>
        Goals &amp; timeline
        <textarea
          rows={3}
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Season fundraising, sponsor tiers, or setup questions"
        />
      </label>

      <div>
        <button type="submit">Record sample request</button>
        {onClose && (
          <button type="button" onClick={onClose}>
            Close
          </button>
        )}
      </div>

      {submitted && (
        <p role="status">
          Sample request recorded for {organization.trim() || "your organization"} ({email.trim()}). No message was sent.
        </p>
      )}
    </form>
  );
}

