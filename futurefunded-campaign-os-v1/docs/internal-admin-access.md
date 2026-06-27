# FutureFunded Campaign OS V1.3R — Internal Admin Production Access Pack

This document locks the operational access pattern for the internal Campaign OS admin area.

## Internal routes covered

- /internal
- /internal/campaign
- /internal/activity
- /internal/insights
- /internal/readiness
- /internal/health
- /internal/ledger
- /internal/ledger/export

## Access principle

The internal admin area must never rely on obscurity alone in production.

Use a long random token for internal access and keep the value out of git, screenshots, logs, and support messages.

Primary token variable:

    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=<long-random-token>

Generate a strong local token:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

or:

    openssl rand -hex 32

## Detected internal environment variables

| Variable | Purpose |
| --- | --- |
| `FUTUREFUNDED_INTERNAL_LEDGER_ENABLED` | Internal admin access setting detected from source. |
| `FUTUREFUNDED_INTERNAL_LEDGER_TOKEN` | Internal admin access setting detected from source. |

## Local setup

Add the token to .env.local:

    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=replace-with-generated-token

Then run:

    pnpm build
    pnpm start

Open internal pages with the token query parameter when production protection requires it:

    /internal?token=<token>
    /internal/campaign?slug=connect-atx-elite&token=<token>
    /internal/activity?slug=connect-atx-elite&token=<token>
    /internal/insights?slug=connect-atx-elite&token=<token>
    /internal/readiness?token=<token>
    /internal/health?token=<token>
    /internal/ledger?slug=connect-atx-elite&token=<token>

## Smoke test

Run the V1.3R smoke script against a running app:

    INTERNAL_ADMIN_BASE_URL=http://localhost:3000 node scripts/smoke/internal-admin-smoke.mjs

or through package scripts:

    INTERNAL_ADMIN_BASE_URL=http://localhost:3000 pnpm smoke:internal-admin

The script intentionally does not print the token.

## Expected behavior

When a token is configured:

- /internal/* with token returns 200
- /internal/ledger/export with token returns 200 text/csv
- /internal/ledger/export without token returns 403

When no token is configured locally:

- /internal/* may be open for local development depending on current source rules
- /internal/ledger/export must remain protected without a token

## Safety guarantees for this pack

- No payment route changes
- No webhook route changes
- No Stripe Checkout behavior changes
- No donor-facing campaign route changes
- No secret values committed
