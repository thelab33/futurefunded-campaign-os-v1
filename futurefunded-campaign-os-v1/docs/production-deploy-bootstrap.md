# FutureFunded Campaign OS V1.3U — Production Deploy Bootstrap

This document is the production deployment bootstrap for FutureFunded Campaign OS.

## Chosen deployment provider

Default provider for this bootstrap:

    Vercel

Reason:

- The app is a Next.js application.
- The GitHub repository is already live.
- The repo has a nested app root, and Vercel supports selecting a project root directory for monorepo-style repositories.
- The app already has a clean local launch gate.

## GitHub repository

    git@github.com:thelab33/futurefunded-campaign-os-v1.git

## Production branch

    master

## Critical app/root directory

The deployment provider must use this root directory:

    futurefunded-campaign-os-v1

Do not deploy from the outer repository root.

## Provider settings

| Setting | Value |
| --- | --- |
| Provider | Vercel |
| Git provider | GitHub |
| Repository | `thelab33/futurefunded-campaign-os-v1` |
| Production branch | `master` |
| Root directory | `futurefunded-campaign-os-v1` |
| Framework preset | Next.js |
| Install command | `pnpm install` |
| Build command | `pnpm build` |
| Predeploy local gate | `pnpm launch:gate` |

## Required local checks before production promotion

From the nested app root:

    pnpm deploy:readiness
    pnpm launch:gate

Clean target:

    Passed: 13
    Warnings: 0
    Failed: 0

## Required provider checks

After GitHub import and environment configuration:

1. Confirm provider detects Next.js.
2. Confirm root directory is `futurefunded-campaign-os-v1`.
3. Confirm build command is `pnpm build`.
4. Confirm production branch is `master`.
5. Confirm environment variables are set in provider dashboard.
6. Deploy preview.
7. Verify health routes.
8. Promote only after local `pnpm launch:gate` is clean.

## Required production routes

    /c/connect-atx-elite
    /api/checkout/health
    /api/stripe/webhook/health
    /api/campaign/connect-atx-elite/ledger
    /internal
    /internal/ledger/export

## Safety guarantees

- No payment route changes.
- No webhook route changes.
- No Stripe Checkout behavior changes.
- No donor-facing campaign logic changes.
- No secret values committed.
