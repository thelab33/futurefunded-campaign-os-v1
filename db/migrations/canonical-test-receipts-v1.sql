CREATE TABLE IF NOT EXISTS ff_donations_production_test.receipt_dispatch (
 attempt_id uuid PRIMARY KEY REFERENCES ff_donations_production_test.attempts(id),
 payload jsonb NOT NULL, state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','accepted','review')),
 first_attempt_at timestamptz, lease_until timestamptz, tries integer NOT NULL DEFAULT 0,
 provider_id text, accepted_at timestamptz
);
REVOKE ALL ON ff_donations_production_test.receipt_dispatch FROM PUBLIC;
