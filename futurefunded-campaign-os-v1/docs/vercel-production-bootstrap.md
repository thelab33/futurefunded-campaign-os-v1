# FutureFunded Campaign OS — Vercel Production Bootstrap

Use this checklist when importing the GitHub repository into Vercel.

## Import project

1. Open Vercel.
2. Add New Project.
3. Import Git repository:

       thelab33/futurefunded-campaign-os-v1

4. Set production branch:

       master

5. Set root directory:

       futurefunded-campaign-os-v1

6. Confirm framework preset:

       Next.js

7. Confirm commands:

       Install Command: pnpm install
       Build Command: pnpm build

## Important nested-root warning

This repo is intentionally nested:

    repository root/
    └── futurefunded-campaign-os-v1/
        ├── package.json
        ├── src/
        ├── public/
        ├── docs/
        └── scripts/

The provider must build from the inner folder.

## Environment variables

Set production values in the provider dashboard. Do not commit secrets.

Required production variables:

    NEXT_PUBLIC_SITE_URL
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    STRIPE_SECRET_KEY
    STRIPE_WEBHOOK_SECRET
    FUTUREFUNDED_INTERNAL_LEDGER_ENABLED
    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN
    DATABASE_URL
    FUTUREFUNDED_DONATION_LEDGER_DRIVER

Recommended internal admin values:

    FUTUREFUNDED_INTERNAL_LEDGER_ENABLED=true
    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN=<long-random-token>

Generate a token locally:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

## Predeploy command

Run locally before production promotion:

    pnpm launch:gate

Expected:

    Passed: 13
    Warnings: 0
    Failed: 0

## Stripe webhook reminder

After the production deployment URL is known, configure Stripe webhook endpoint to the production webhook route:

    https://<production-domain>/api/stripe/webhook

Do not change webhook code during deploy bootstrap.

## Domain reminder

Use the final production domain only after:

- Provider build passes.
- Health routes respond.
- Stripe webhook secret is configured.
- Launch gate remains clean.
- Internal export remains protected without token.

## Safety guarantees

- No payment code changes.
- No webhook code changes.
- No secret values committed.
