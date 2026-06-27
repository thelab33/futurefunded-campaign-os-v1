# FutureFunded Campaign OS — Production Promotion Checklist

Use this checklist before pointing production traffic to the deployed app.

## Local release gate

From the nested app root:

    pnpm deploy:readiness
    pnpm launch:gate

Required result:

    Passed: 13
    Warnings: 0
    Failed: 0

## Provider configuration

Confirm:

- GitHub repository connected.
- Production branch is `master`.
- Root directory is `futurefunded-campaign-os-v1`.
- Framework preset is Next.js.
- Install command is `pnpm install`.
- Build command is `pnpm build`.
- Environment variables are configured in provider dashboard.
- No secrets are committed to GitHub.

## Production environment variables

Confirm these are present in the provider dashboard:

    NEXT_PUBLIC_SITE_URL
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
    STRIPE_SECRET_KEY
    STRIPE_WEBHOOK_SECRET
    FUTUREFUNDED_INTERNAL_LEDGER_ENABLED
    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN
    DATABASE_URL
    FUTUREFUNDED_DONATION_LEDGER_DRIVER

## Route checks

Verify these routes after deploy:

    /c/connect-atx-elite
    /api/checkout/health
    /api/stripe/webhook/health
    /api/campaign/connect-atx-elite/ledger

## Internal admin checks

Verify:

- `/internal` requires token when protection is enabled.
- `/internal/ledger/export` returns 403 without token.
- `/internal/ledger/export?...&token=<token>` returns `text/csv`.
- Token values never appear in logs.

## Stripe checks

Verify:

- Checkout health route responds.
- Webhook health route responds.
- Stripe webhook endpoint is configured in Stripe dashboard.
- Stripe webhook secret in provider matches Stripe dashboard.
- No payment logic changed during deployment bootstrap.

## Promotion decision

Promote only if:

    local launch gate passed
    provider build passed
    route checks passed
    internal export protection passed
    Stripe webhook configured
    no secrets committed

## Rollback

If any production check fails:

1. Do not point the domain to the new deployment.
2. Keep the previous working deployment active.
3. Review provider logs.
4. Fix through a new branch and lock.
5. Rerun `pnpm launch:gate`.
