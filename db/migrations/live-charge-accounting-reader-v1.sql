BEGIN;
-- Additional read-only column for the existing dedicated live financial reader.
-- Apply only on the verified production ledger database after role review.
GRANT SELECT (charge_id) ON ff_donations_live.attempts TO ff_live_financial_reader;
COMMIT;
