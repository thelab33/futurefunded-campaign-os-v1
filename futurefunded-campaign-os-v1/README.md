# FutureFunded Campaign OS V1

A from-scratch Next.js campaign surface that treats the public fundraiser as a compact enterprise-style Campaign Operating System instead of a patched landing page.

## What this is

- Public route: `/c/connect-atx-elite`
- App Router structure
- Server-rendered campaign data contract
- Client-only action shell for share and prototype checkout drawer
- Single visual authority: `src/styles/campaign-os.css`
- No Flask/Jinja dependency
- No live Stripe calls included yet

## Run locally

```bash
pnpm install
pnpm dev
```

Open:

```txt
http://localhost:3000/c/connect-atx-elite
```

## Build

```bash
pnpm typecheck
pnpm build
```

## Important payment note

This blueprint intentionally does not take live payments. Wire the checkout drawer to Stripe only after the visual contract is approved.

For a new build, prefer Stripe Checkout Sessions with Payment Element unless you specifically need lower-level Payment Intent control.

## Suggested production stack

- Next.js App Router for public campaign, homepage, donor portal, sponsor portal, and admin surfaces
- Stripe Checkout Sessions + Payment Element for new checkout architecture
- Supabase/Postgres or Neon/Postgres for campaign/org/donor/sponsor data
- S3/R2 for media
- Vercel for public frontend deployment
- Existing Flask app can remain temporarily as a private/internal API until replaced
