# V1.4D Security Headers + Public Surface Hardening Report

Generated: 2026-06-28T04:51:42.517Z

## Scope

Production security posture and public surface verification after header hardening patch.

## Verified

- HTTPS redirect posture.
- Redirect-aware root/www handling.
- Public campaign/success/root route availability.
- Payment and webhook health no-regression.
- Public ledger availability.
- Internal ledger export protection without token.
- robots.txt and sitemap.xml exposure.
- Open Graph/icon content types.
- Method restrictions on sensitive endpoints.
- Public API response shape and real secret-value leak scan.
- Browser console, hydration, page error, and failed request scan.
- Security headers live: X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy.
- CSP intentionally deferred to avoid breaking Stripe/Next/Vercel runtime behavior.

## Warnings

- root: redirect observed and recorded status=307 location=/c/connect-atx-elite

## Result

V1.4D production security headers and public surface hardening sweep passed.
