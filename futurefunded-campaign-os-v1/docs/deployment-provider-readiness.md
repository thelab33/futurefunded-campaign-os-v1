# FutureFunded Campaign OS V1.3T — Deployment Provider Readiness Pack

This document is the deployment-provider handoff for FutureFunded Campaign OS.

## Current repository

    git@github.com:thelab33/futurefunded-campaign-os-v1.git

## Critical nested app root

The GitHub repository has a nested app package.

Deployment providers must use this app/root directory:

    futurefunded-campaign-os-v1

Do not use the repository root as the app root unless the provider is explicitly configured to run commands inside the nested app package.

## Required install/build settings

Recommended provider settings:

| Setting | Value |
| --- | --- |
| Root directory | `futurefunded-campaign-os-v1` |
| Package manager | `pnpm` |
| Install command | `pnpm install` |
| Build command | `pnpm build` |
| Start command | `pnpm start` or provider-managed Next.js start |
| Required predeploy check | `pnpm launch:gate` |

## Required predeploy gate

Before promoting a deployment, run:

    pnpm launch:gate

The clean target is:

    Passed: 13
    Warnings: 0
    Failed: 0

The gate verifies:

- TypeScript typecheck.
- Production build.
- Production server boot.
- Internal admin smoke.
- Protected CSV export remains 403 without token.
- Authenticated CSV export returns 200 text/csv when token is configured.
- Public campaign route responds.
- Checkout health route responds.
- Webhook health route responds.
- Token values are redacted from logs.

## Production environment checklist

See:

    docs/production-env-checklist.md

## GitHub deployment handoff

See:

    docs/github-deployment-handoff.md

## Internal admin access

See:

    docs/internal-admin-access.md

## Safety guarantees for this pack

- No payment route changes.
- No webhook route changes.
- No Stripe Checkout behavior changes.
- No donor-facing campaign route changes.
- No secret values committed.
