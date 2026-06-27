# FutureFunded Campaign OS V1.3S — Production Launch Gate

The production launch gate is the repeatable pre-deploy command for Campaign OS.

## Command

    pnpm launch:gate

## What it verifies

- TypeScript typecheck passes.
- Production build passes.
- Next production server starts.
- Internal admin smoke passes.
- Protected CSV export remains 403 without a token.
- Public campaign route responds.
- Checkout health route responds.
- Webhook health route responds.
- Campaign ledger diagnostic route responds.
- Final launch-ready summary prints.

## Optional environment variables

    LAUNCH_GATE_PORT=3000
    LAUNCH_GATE_BASE_URL=http://localhost:3000
    LAUNCH_GATE_CAMPAIGN_SLUG=connect-atx-elite
    LAUNCH_GATE_START_LOG=/tmp/futurefunded-launch-gate-next-start.log

## Internal token behavior

The script reads these token variables without printing secret values:

    FUTUREFUNDED_INTERNAL_LEDGER_TOKEN
    INTERNAL_ADMIN_TOKEN
    FUTUREFUNDED_INTERNAL_ADMIN_TOKEN

When a token is present, the gate also validates authenticated CSV export behavior.

When no token is present, the gate still requires the unauthenticated CSV export route to remain protected with 403.

## Safety guarantees

- No payment route changes.
- No webhook route changes.
- No Stripe Checkout behavior changes.
- No donor-facing campaign route changes.
- No secret values committed.
