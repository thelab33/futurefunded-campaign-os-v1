import type { Metadata } from "next";
import Link from "next/link";
import { getCampaign } from "../../../../lib/campaign";

type SuccessPageProps = {
  params: Promise<{ slug: string }> | { slug: string };
  searchParams?: Promise<{ session_id?: string }> | { session_id?: string };
};

export const metadata: Metadata = {
  title: "Thank you — FutureFunded",
  description: "Thank you for supporting this FutureFunded campaign.",
};

export default async function CampaignSuccessPage({
  params,
  searchParams,
}: SuccessPageProps) {
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const campaign = getCampaign(slug);
  const sessionId = query.session_id;

  return (
    <main className="ffSuccessPage">
      <section className="ffSuccessCard">
        <p className="ffKicker">Stripe checkout complete</p>
        <h1>Thank you for backing the season.</h1>
        <p>
          Your support helps {campaign.teamName} cover real season needs like gym
          time, tournament fees, meals, gear, and travel. Verified donation totals
          will be updated after Stripe confirms payment through the webhook ledger.
        </p>

        {sessionId ? (
          <span className="ffSuccessMeta">Stripe session received. Verified ledger is active.</span>
        ) : null}

        <div className="ffSuccessActions">
          <Link className="ffBtn ffBtn--primary" href={`/c/${campaign.slug}`}>
            Back to campaign
          </Link>
          <Link className="ffBtn ffBtn--light" href={`/c/${campaign.slug}#share`}>
            Share campaign
          </Link>
        </div>
      </section>
    </main>
  );
}
