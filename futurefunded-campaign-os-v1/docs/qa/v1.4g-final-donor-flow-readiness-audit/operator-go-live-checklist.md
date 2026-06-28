# V1.4G Final Donor-Flow Real-User Readiness Checklist

Generated: 2026-06-28T07:05:46.615334+00:00

## Safety posture

- No product code changes in this wave.
- No Stripe charge created.
- No checkout session POST submitted by the audit.
- Checkout/session posture verified by health endpoint only.
- Webhook posture verified by health endpoint only.
- Internal export protection verified with no token and fake token.

## Live URLs

- Campaign: `https://getfuturefunded.com/c/connect-atx-elite`
- Success: `https://getfuturefunded.com/c/connect-atx-elite/success`
- Canonical root: `https://getfuturefunded.com`

## API/route checks

- `GET https://getfuturefunded.com/api/checkout/health` → `200`
- `GET https://getfuturefunded.com/api/stripe/webhook/health` → `200`
- `GET https://getfuturefunded.com/api/campaign/connect-atx-elite/ledger` → `200`
- `GET https://getfuturefunded.com/internal/ledger/export?slug=connect-atx-elite&limit=10` → `403`
- `GET https://getfuturefunded.com/internal/ledger/export?slug=connect-atx-elite&limit=10&token=definitely-not-valid` → `403`
- `GET https://getfuturefunded.com/robots.txt` → `200`
- `GET https://getfuturefunded.com/sitemap.xml` → `200`

## Browser readiness checks

- `mobile-390/campaign` → status `200`, overflow `False`, screenshot `mobile-390-campaign.png`
- `mobile-390/success` → status `200`, overflow `False`, screenshot `mobile-390-success.png`
- `mobile-390/root` → status `200`, overflow `False`, screenshot `mobile-390-root.png`
- `mobile-390/www_campaign` → status `200`, overflow `False`, screenshot `mobile-390-www_campaign.png`
- `mobile-430/campaign` → status `200`, overflow `False`, screenshot `mobile-430-campaign.png`
- `mobile-430/success` → status `200`, overflow `False`, screenshot `mobile-430-success.png`
- `mobile-430/root` → status `200`, overflow `False`, screenshot `mobile-430-root.png`
- `mobile-430/www_campaign` → status `200`, overflow `False`, screenshot `mobile-430-www_campaign.png`
- `desktop-1440/campaign` → status `200`, overflow `False`, screenshot `desktop-1440-campaign.png`
- `desktop-1440/success` → status `200`, overflow `False`, screenshot `desktop-1440-success.png`
- `desktop-1440/root` → status `200`, overflow `False`, screenshot `desktop-1440-root.png`
- `desktop-1440/www_campaign` → status `200`, overflow `False`, screenshot `desktop-1440-www_campaign.png`

## Donor-flow operator checklist

Before sharing the link publicly:

- Open the campaign URL on your phone using cellular data.
- Confirm the hero loads quickly and the donation CTA is visible without confusion.
- Tap the amount selector once and confirm the selected amount is clear.
- Do not submit a real payment during this checklist unless intentionally making a live donation.
- Confirm trust language is visible near the donation area.
- Confirm the share/QR area is visible and understandable.
- Confirm the success page loads and feels trustworthy.
- Confirm `getfuturefunded.com/c/connect-atx-elite` is the URL you share.
- Send one manual test share link to yourself or family and confirm the preview title/image look right.

## Live-payment operator checklist

Only when ready to accept money:

- Confirm Stripe Dashboard is in live mode.
- Confirm webhook endpoint shows healthy delivery in Stripe.
- Confirm a real donation receipt email destination is valid.
- Make one intentional small live donation only if you want a real production payment proof.
- Confirm donation appears in Stripe and FutureFunded ledger.
- Confirm receipt/success page is understandable.
- Do not repeatedly test live payments.

## Emergency rollback checklist

- If a visual issue appears, revert or disable `src/app/v14f-polish.css` import.
- If a payment issue appears, do not patch blindly; first check Stripe Dashboard events and webhook logs.
- If donor reports confusion, capture their device/browser and screenshot.
- If DNS/domain issue appears, verify Vercel aliases for apex and www.

## Screenshot proof

- `screenshots/desktop-1440-campaign.png`
- `screenshots/desktop-1440-root.png`
- `screenshots/desktop-1440-success.png`
- `screenshots/desktop-1440-www_campaign.png`
- `screenshots/mobile-390-campaign.png`
- `screenshots/mobile-390-root.png`
- `screenshots/mobile-390-success.png`
- `screenshots/mobile-390-www_campaign.png`
- `screenshots/mobile-430-campaign.png`
- `screenshots/mobile-430-root.png`
- `screenshots/mobile-430-success.png`
- `screenshots/mobile-430-www_campaign.png`

## Verdict

`safeToHandOffToOperator: true`
