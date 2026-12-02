# FutureFunded PCR-V1 release guardian

The production capability register remains the launch planning authority. Historical evidence is preserved. This guardian binds new **local** acceptance to a source-tree fingerprint; it does not change a gate to accepted, claim a deployment is ready, or authorize live operations.

## Commands

- `npm run ff:release:guardian` — application lint, full TypeScript, 113+ financial/publication/recognition regressions, Git whitespace checks, PCR inventory, source fingerprint.
- `npm run ff:release:guardian:database` — isolated socket-only PostgreSQL rehearsal of the installed live ledger ownership, reader grants, connected lifecycle and production recognition migrations. Requires existing server binaries (`FF_TEST_PG_BIN` can point to their directory). No production credentials are used.
- `python3 release/signature-v1/release-guardian.py --all` — combined local acceptance. Results go into `~/futurefunded-reviews/release-guardian-v1-*/results.json`.
- `npm run ff:release:status` — current PCR-V1 planning status.

The included GitHub workflow runs local acceptance and disposable database rehearsal on the Signature release branch without deployment credentials. It must be pushed, observed passing, and configured as a required status check in the repository's branch/ruleset settings. This workflow is **not** a production deployment or promotion gate. Vercel deployment enforcement and fresh hosted/provider evidence remain required before launch.

## Financial settlement

`FF_PRODUCTION_SETTLEMENT_ENABLED=1` and an explicitly reviewed JSON campaign-to-account map in `FF_PRODUCTION_SETTLEMENT_ACCOUNT_SCOPE` enable a private owner-only account-wide USD balance and recent payout snapshot. Leave disabled until account-wide disclosure is authorized, provider permissions verified and hosted qualification complete. The existing owner and financial ownership checks remain required. Up to three payouts and up to two pages of 100 underlying balance transactions per eligible automatic payout are examined; incomplete or manual payout attribution is never marked matched. Matching provider arithmetic is not confirmation of bank settlement or lifetime campaign reconciliation. No changes to checkout, payout or refund mutation permissions are made. The existing receipt delivery and full payout reconciliation indicators remain false until separately qualified.

## Sponsor recognition

`FF_PRODUCTION_SPONSOR_RECOGNITION_ENABLED=1` requires existing flagship sponsorship and publication authority. Keep disabled until `organizer-sponsor-recognition-production-v1.sql` and its prerequisites have been rehearsed, reviewed and applied by an authorized migration principal. Existing approvals default to private for production; an authorized owner must explicitly reapprove the saved snapshot, including logo, in Studio. Closing a relationship or withdrawing a campaign hides the public name and logo; public content remains independent of live checkout readiness. This production recognition path is flagship-scoped, consistent with the existing production sponsorship policy.

## Non-goals and launch requirements

No provider account onboarding, live charge, refund, payout, email delivery, database migration on a hosted database, public activation or deployment is performed by the package. Production approvals, real account mapping, current role grants and schema compatibility, genuine hosted Stripe events, receipt delivery, complete financial reconciliation, customer onboarding, rollback and deployment enforcement still need appropriate evidence. Do not set approval switches merely because local acceptance passed.
