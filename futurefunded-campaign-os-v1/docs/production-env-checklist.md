# FutureFunded Campaign OS — Production Environment Checklist

Use this checklist when configuring a deployment provider.

## App root

    futurefunded-campaign-os-v1

## Public app settings

| Variable | Required | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Public site origin, for example `https://getfuturefunded.com`. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Yes | Stripe publishable key. Use live key only when ready for real payments. |

## Stripe server settings

| Variable | Required | Notes |
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | Yes | Stripe secret key. Never expose this in client code. |
| `STRIPE_WEBHOOK_SECRET` | Yes | Webhook signing secret for Stripe webhook verification. |

## Internal admin access

| Variable | Required | Notes |
| --- | --- | --- |
| `FUTUREFUNDED_INTERNAL_LEDGER_ENABLED` | Yes for production protection | Use `true` when internal admin token protection should be enforced. |
| `FUTUREFUNDED_INTERNAL_LEDGER_TOKEN` | Yes for production protection | Long random token. Do not commit or print. |

Generate a token locally:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

## Ledger storage

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | Required for production Postgres mode | Use provider-managed Postgres or an external Postgres URL. |
| `FUTUREFUNDED_DONATION_LEDGER_DRIVER` | Recommended | Use the driver expected by the current storage adapter. |

## Production smoke

After setting environment variables:

    pnpm launch:gate

Expected clean result:

    Warnings: 0
    Failed: 0

## Do not commit

Never commit these files:

    .env
    .env.local
    .env.production
    .env.production.local

## Safety guarantees

- No payment route changes.
- No webhook route changes.
- No secret values committed.
