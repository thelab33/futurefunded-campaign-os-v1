/** A receipt URL is a bearer link: never publish, persist in browser storage or log it. */
export function safeReceiptURL(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 4096 || /[\s\u0000-\u001f\u007f]/u.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "pay.stripe.com" && !url.port && !url.username && !url.password && !url.hash &&
      /^\/receipts\/payment\/[A-Za-z0-9_-]+$/.test(url.pathname) ? url.href : null;
  } catch { return null; }
}
