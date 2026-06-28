# V1.6D.2 Homepage Root Separation Production Lock

Generated: 2026-06-28T20:05:55.494916+00:00

## Scope

Production verification that `/` serves the platform homepage while `/c/connect-atx-elite` remains the live campaign.

## Route contract

- `/` → platform homepage
- `www.getfuturefunded.com/` → platform homepage
- `/c/connect-atx-elite` → live campaign

## Safety

- Campaign page guarded.
- Success page guarded.
- Checkout/webhook/ledger/export health verified.
- Payment, webhook, checkout, ledger, campaign, and success files unchanged.
- No live charge created.

## Screenshot review

- `mobile-390/homepage` → status `200`, overflow `False`, screenshot `mobile-390-homepage.png`
- `mobile-390/www_homepage` → status `200`, overflow `False`, screenshot `mobile-390-www_homepage.png`
- `mobile-390/campaign` → status `200`, overflow `False`, screenshot `mobile-390-campaign.png`
- `mobile-430/homepage` → status `200`, overflow `False`, screenshot `mobile-430-homepage.png`
- `mobile-430/www_homepage` → status `200`, overflow `False`, screenshot `mobile-430-www_homepage.png`
- `mobile-430/campaign` → status `200`, overflow `False`, screenshot `mobile-430-campaign.png`
- `tablet-768/homepage` → status `200`, overflow `False`, screenshot `tablet-768-homepage.png`
- `tablet-768/www_homepage` → status `200`, overflow `False`, screenshot `tablet-768-www_homepage.png`
- `tablet-768/campaign` → status `200`, overflow `False`, screenshot `tablet-768-campaign.png`
- `desktop-1440/homepage` → status `200`, overflow `False`, screenshot `desktop-1440-homepage.png`
- `desktop-1440/www_homepage` → status `200`, overflow `False`, screenshot `desktop-1440-www_homepage.png`
- `desktop-1440/campaign` → status `200`, overflow `False`, screenshot `desktop-1440-campaign.png`

## Screenshots

- `screenshots/desktop-1440-campaign.png`
- `screenshots/desktop-1440-homepage.png`
- `screenshots/desktop-1440-www_homepage.png`
- `screenshots/mobile-390-campaign.png`
- `screenshots/mobile-390-homepage.png`
- `screenshots/mobile-390-www_homepage.png`
- `screenshots/mobile-430-campaign.png`
- `screenshots/mobile-430-homepage.png`
- `screenshots/mobile-430-www_homepage.png`
- `screenshots/tablet-768-campaign.png`
- `screenshots/tablet-768-homepage.png`
- `screenshots/tablet-768-www_homepage.png`

## Verdict

- Root is platform homepage.
- WWW root is platform homepage.
- Campaign route is still campaign.
- No horizontal overflow detected.
- Production smoke passed.
