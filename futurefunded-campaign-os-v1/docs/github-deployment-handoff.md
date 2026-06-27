# FutureFunded Campaign OS — GitHub Deployment Handoff

## GitHub repository

    git@github.com:thelab33/futurefunded-campaign-os-v1.git

## Branch

Production-ready branch:

    master

Latest local lock before this document:

    campaign-os-v1.3s1-tokenized-launch-gate-fix-lock

## App root warning

This repository contains the app in a nested folder.

Provider app/root directory:

    futurefunded-campaign-os-v1

The nested folder contains:

    package.json
    pnpm-lock.yaml
    src/
    public/
    docs/
    scripts/

## Required provider commands

Install:

    pnpm install

Build:

    pnpm build

Predeploy safety gate:

    pnpm launch:gate

## Recommended provider workflow

1. Connect GitHub repository.
2. Select `master` as the deploy branch.
3. Set root directory to `futurefunded-campaign-os-v1`.
4. Add production environment variables.
5. Run build.
6. Run `pnpm launch:gate` before promoting production traffic.
7. Confirm public route, checkout health, webhook health, and internal export protection.

## Required routes to verify

    /c/connect-atx-elite
    /api/checkout/health
    /api/stripe/webhook/health
    /api/campaign/connect-atx-elite/ledger
    /internal
    /internal/ledger/export

## Internal admin reminder

Internal admin URLs must not be shared publicly.

CSV export must remain protected without token access.

## Safety guarantees

- No payment route changes.
- No webhook route changes.
- No Stripe Checkout behavior changes.
- No donor-facing campaign route changes.
