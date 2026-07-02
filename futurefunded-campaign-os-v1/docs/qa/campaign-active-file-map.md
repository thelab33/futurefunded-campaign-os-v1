# FutureFunded Campaign Active File Map

## Route

- src/app/c/[slug]/page.tsx

## Global CSS

- src/app/globals.css
- src/app/ff-component-authority.css

## Public campaign template

- src/components/campaign/CampaignOS.tsx

## Client behavior / checkout

- src/components/campaign/CampaignActions.tsx

## Supporting campaign components

- src/components/campaign/CampaignLedger.tsx
- src/components/campaign/CampaignVerifiedTotalsBadge.tsx
- src/components/campaign/CampaignMedia.tsx

## Data/model

- src/lib/campaign.ts
- src/lib/campaign-verified-totals.ts
- src/lib/donation-ledger.ts
- src/lib/donation-ledger-store.ts
- src/lib/donation-ledger-local-store.ts
- src/lib/donation-ledger-postgres-store.ts

## APIs

- src/app/api/campaign/[slug]/ledger/route.ts
- src/app/api/checkout/session/route.ts
- src/app/api/checkout/health/route.ts
- src/app/api/stripe/webhook/route.ts
- src/app/api/stripe/webhook/health/route.ts

## Assets

- public/images/campaign/connect-atx-elite/
src/app/globals.css:1:@import "./ff-component-authority.css";
src/app/globals.css:8:   - Campaign-specific layout remains in ff-component-authority.css.
src/app/globals.css.bak-before-atlas-v7-20260701T224613:1:@import "./ff-component-authority.css";
src/app/globals.css.bak-before-atlas-v7-20260701T224613:6:   Campaign-specific design lives in src/app/ff-component-authority.css.
src/app/layout.tsx:1:import "./globals.css";
src/app/page.module.css:10:   Global browser/reset foundation lives in src/app/globals.css.
src/app/layout.tsx.bak-before-atlas-v7-20260701T230418:1:import "./globals.css";
src/components/campaign/CampaignActions.tsx.bak-before-atlas-v7-20260701T230036:12:import type { Campaign, CampaignSponsorTier } from "../../lib/campaign";
src/components/campaign/CampaignActions.tsx.bak-before-atlas-v7-20260701T230036:13:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignMedia.tsx.bak-before-v8-final-cleanup-20260702T033915:4:import type { CampaignMediaItem } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-atlas-v7-20260701T225333:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-atlas-v7-20260701T225333:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-atlas-v7-20260701T225333:21:} from "./CampaignActions";
src/components/campaign/CampaignLedger.tsx.bak-before-v8-final-cleanup-20260702T033915:8:} from "../../lib/campaign";
src/components/campaign/CampaignLedger.tsx.bak-before-v8-final-cleanup-20260702T033915:9:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignVerifiedTotalsBadge.tsx:1:import type { Campaign, MoneyCents } from "../../lib/campaign";
src/components/campaign/CampaignVerifiedTotalsBadge.tsx:2:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx:21:} from "./CampaignActions";
src/components/campaign/CampaignActions.tsx:12:import type { Campaign, CampaignSponsorTier } from "../../lib/campaign";
src/components/campaign/CampaignActions.tsx:13:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignMedia.tsx.bak-before-v7-media-cleanup-20260701T235256:4:import type { CampaignMediaItem } from "../../lib/campaign";
src/components/campaign/CampaignMedia.tsx:4:import type { CampaignMediaItem } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v84-hero-jsx-20260702T041559:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v84-hero-jsx-20260702T041559:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v84-hero-jsx-20260702T041559:21:} from "./CampaignActions";
src/components/campaign/CampaignLedger.tsx.bak-before-v7-ledger-cleanup-20260701T235256:8:} from "../../lib/campaign";
src/components/campaign/CampaignLedger.tsx.bak-before-v7-ledger-cleanup-20260701T235256:9:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v9-hero-rebuild-20260702T043026:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v9-hero-rebuild-20260702T043026:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v9-hero-rebuild-20260702T043026:21:} from "./CampaignActions";
src/components/campaign/CampaignOS.tsx.bak-before-v96-real-images-20260702T135311:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v96-real-images-20260702T135311:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v96-real-images-20260702T135311:21:} from "./CampaignActions";
src/components/campaign/CampaignOS.tsx.bak-before-v7-escape-fix-20260701T233743:13:import type { Campaign } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v7-escape-fix-20260701T233743:14:import { formatMoney } from "../../lib/campaign";
src/components/campaign/CampaignOS.tsx.bak-before-v7-escape-fix-20260701T233743:21:} from "./CampaignActions";
src/components/campaign/CampaignLedger.tsx:8:} from "../../lib/campaign";
src/components/campaign/CampaignLedger.tsx:9:import { formatMoney } from "../../lib/campaign";
