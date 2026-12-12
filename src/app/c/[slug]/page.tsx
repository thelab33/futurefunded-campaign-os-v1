import { readHostedPublicJournal } from "@/server/campaigns/hosted-public-journal";
import { canonicalInquiryRequestAllowed } from "@/server/organizer/publication-policy";

import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { campaignSearchData } from "@/server/campaigns/public-search-data";
import { resolveCampaignView } from "@/domain/campaigns/public-view";

import {
  isVerifiedFundingProjection,
  resolvePaymentPresentation,
} from "@/domain/campaigns/payment-presentation";

import {
  productionRecognitionEnabled,
  productionSponsorshipEnabled,
} from "@/server/organizer/production-sponsorship-policy";

import {
  productionCampaignOperationEnabled,
} from "@/server/organizer/production-publication-policy";

import {
  productionOrganizerRuntimeConfig,
} from "@/server/organizer/production-config";

import {
  hostedPublicOperationsEnabled,
} from "@/server/organizer/hosted-public-policy";

import {
  hostedOrganizerPreviewConfig,
  hostedOrganizerRequestAllowed,
} from "@/server/organizer/hosted-preview-config";

import {
  resolvePublicCampaign,
} from "@/server/campaigns/public-resolution";

import {
  localDispatchPublishingEnabled,
  localDispatchRequestAllowed,
} from "@/server/organizer/publication-policy";

import {
  readApprovedLocalDispatch,
} from "@/server/organizer/dispatch-store";

import {
  getOrganizerDispatchDatabase,
} from "@/server/organizer/dispatch-database";

import {
  campaignMetadataOrigin,
  campaignPublicMetadata,
} from "@/server/campaigns/public-metadata";

import {
  campaignCheckoutContext,
  type CampaignCheckout,
} from "@/server/donations/context";

import {
  newsletterReady,
} from "@/server/newsletter-store";

import {
  publicCampaignSnapshot,
} from "@/domain/campaigns/season-dispatch";

import {
  campaignIndexingEnabled,
} from "@/config/site";

import {
  campaignPublicLink,
} from "@/server/campaigns/approved-public-links";

import {
  CampaignExperience,
} from "@/components/campaign/CampaignExperience";

import {
  toCampaignPresentationV1,
} from "@/server/campaigns/presentation-adapter";

import {
  localTrustEnabled,
  readApprovedTrust,
} from "@/server/organizer/campaign-trust";

import {
  localInquiryReady,
} from "@/server/organizer/public-partnership-inquiry";

import {
  readApprovedRecognition,
} from "@/server/organizer/sponsor-recognition";

import {
  withPublicContactRecord,
} from "@/server/campaigns/public-information";

import {
  localJournalPreview,
} from "@/server/campaigns/local-journal";

import journalStyles from "@/components/campaign/CampaignJournalPreview.module.css";

/**
 * FUTUREFUNDED
 * Canonical Public Campaign Application
 *
 * Responsibilities:
 *
 * - Authoritative campaign publication
 * - Verified financial presentation
 * - Canonical checkout readiness
 * - Approved organizer content
 * - Sponsorship inquiries and recognition
 * - Campaign updates
 * - Newsletter availability
 * - Public metadata and structured search data
 * - Private organizer journal previews
 *
 * Campaign design and interaction remain owned by
 * CampaignExperience.
 *
 * Financial readiness must never be manufactured
 * by the page or overridden by organizer identity.
 */

export const dynamic = "force-dynamic";
export const revalidate = 0;

type Props = {
  params: Promise<{
    slug: string;
  }>;

  searchParams: Promise<{
    checkout?: string;
    view?: string | string[];
    studio?: string | string[];
  }>;
};

/* ========================================================
   PUBLIC CAMPAIGN METADATA
   ======================================================== */

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const [
    { slug },
    query,
  ] = await Promise.all([
    params,
    searchParams,
  ]);

  const result =
    await resolvePublicCampaign(slug);

  if (result.state !== "published") {
    return {
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const previewRequested =
    query.studio !== undefined ||
    query.checkout !== undefined;

  const canonical =
    campaignPublicLink(
      slug,
      result.persisted,
      previewRequested
    );

  const imageOrigin = canonical
    ? new URL(canonical).origin
    : await campaignMetadataOrigin(true);

  return campaignPublicMetadata(
    result.campaign,
    canonical,
    imageOrigin,
    `/c/${encodeURIComponent(slug)}/social-image`,
    !previewRequested &&
      Boolean(canonical) &&
      campaignIndexingEnabled()
  );
}

/* ========================================================
   SAFE FINANCIAL PRESENTATION
   ======================================================== */

function closedCheckout(): CampaignCheckout {
  return {
    ready: false,
    mode: "preview",
    funding: null,
    details: null,
  };
}

/**
 * Only verified live-ledger projections are eligible
 * for public fundraising totals.
 *
 * Stripe test payments must never increase publicly
 * displayed campaign progress.
 */
function verifiedPublicFunding(
  checkout: CampaignCheckout
): CampaignCheckout["funding"] {
  const funding = checkout.funding;

  if (
    !funding ||
    !isVerifiedFundingProjection(
      funding.source,
      funding.raised,
      funding.gifts
    )
  ) {
    return null;
  }

  return funding;
}

/* ========================================================
   SANITIZED SERVER DIAGNOSTICS
   ======================================================== */

function reportCampaignReadiness(
  slug: string,
  persisted: boolean,
  donations: boolean,
  studioPreview: boolean,
  checkout: CampaignCheckout
): void {
  if (
    process.env.NODE_ENV !== "development" &&
    process.env.FF_PAYMENT_DIAGNOSTICS !== "1"
  ) {
    return;
  }

  console.info(
    "[FF_CAMPAIGN_READINESS]",
    {
      campaign: slug,

      persisted,

      donations,

      studioPreview,

      configuredMode:
        checkout.configuredMode ?? "unknown",

      effectiveMode:
        checkout.mode,

      ready:
        checkout.ready,

      blocker:
        checkout.blocker ?? "not_reported",

      fundingAvailable:
        Boolean(verifiedPublicFunding(checkout)),

      recipientDetailsAvailable:
        Boolean(checkout.details),
    }
  );
}

/* ========================================================
   PUBLIC CAMPAIGN APPLICATION
   ======================================================== */

export default async function CampaignPage({
  params,
  searchParams,
}: Props) {
  /* ------------------------------------------------------
     1. Authoritative public campaign resolution
     ------------------------------------------------------ */

  const [
    { slug },
    query,
    requestHeaders,
  ] = await Promise.all([
    params,
    searchParams,
    headers(),
  ]);

  const result =
    await resolvePublicCampaign(slug);

  if (result.state === "unavailable") {
    throw new Error(
      "Campaign lookup unavailable"
    );
  }

  if (result.state !== "published") {
    notFound();
  }

  const source = result.campaign;

  const now = new Date();

  const studioRequested =
    query.studio !== undefined;

  const publicRequest =
    !studioRequested;

  /* ------------------------------------------------------
     2. Resolve journal and canonical payment context
     ------------------------------------------------------ */

  const [
    journal,
    checkout,
  ] = await Promise.all([
    localJournalPreview(
      source,
      query.studio
    ),

    publicRequest
      ? campaignCheckoutContext(slug)
      : Promise.resolve(closedCheckout()),
  ]);

  const payment =
    resolvePaymentPresentation(
      checkout.mode,
      checkout.ready &&
        source.capabilities.donations,
      checkout.configuredMode
    );

  const funding =
    verifiedPublicFunding(checkout);

  reportCampaignReadiness(
    slug,
    result.persisted,
    source.capabilities.donations,
    studioRequested,
    checkout
  );

  /**
   * No owner qualification override.
   *
   * No hardcoded payment campaign.
   *
   * Only the canonical checkout context can establish
   * whether a payment session may be created.
   */

  /* ------------------------------------------------------
     3. Independent organizer operation authorization
     ------------------------------------------------------ */

  const hostedPublic =
    hostedPublicOperationsEnabled(slug);

  const hostedConfig =
    hostedPublic
      ? hostedOrganizerPreviewConfig()
      : null;

  const hostedRequestAllowed =
    Boolean(
      hostedPublic &&
      hostedConfig &&
      hostedOrganizerRequestAllowed(
        requestHeaders,
        hostedConfig.origin
      )
    );

  const productionConfig =
    productionOrganizerRuntimeConfig();

  const productionRequestAllowed =
    Boolean(
      productionConfig &&
      hostedOrganizerRequestAllowed(
        requestHeaders,
        productionConfig.origin
      )
    );

  const productionUpdates =
    result.persisted &&
    productionCampaignOperationEnabled(
      slug,
      "updates"
    );

  const productionContact =
    result.persisted &&
    productionCampaignOperationEnabled(
      slug,
      "contact"
    );

  const localUpdatesEnabled =
    localDispatchPublishingEnabled(slug);

  const localUpdatesAllowed =
    localUpdatesEnabled &&
    localDispatchRequestAllowed(
      slug,
      requestHeaders
    );

  const updatesConfigured =
    productionUpdates ||
    hostedPublic ||
    localUpdatesEnabled;

  const updatesAuthorized =
    productionUpdates
      ? productionRequestAllowed
      : hostedPublic
        ? hostedRequestAllowed
        : localUpdatesAllowed;

  const publicContentAllowed =
    publicRequest &&
    journal.state === "off";

  /* ------------------------------------------------------
     4. Approved campaign updates
     ------------------------------------------------------ */

  const mirrorPublicJournal =
    publicContentAllowed &&
    slug === "connect-atx-elite" &&
    process.env.NODE_ENV === "development" &&
    !process.env.VERCEL &&
    !process.env.VERCEL_ENV &&
    requestHeaders.get("host") === "127.0.0.1:3400";

  let updatesUnavailable = false;

  const approvedUpdates = mirrorPublicJournal
    ? await readHostedPublicJournal().catch(() => {
        updatesUnavailable = true;
        return [];
      })
    : publicContentAllowed &&
    updatesConfigured &&
    updatesAuthorized

      ? await Promise.resolve()
          .then(() =>
            readApprovedLocalDispatch(
              getOrganizerDispatchDatabase(),
              slug,
              now
            )
          )
          .catch(() => {
            updatesUnavailable = true;

            return [];
          })

      : [];

  /**
   * Preserve private Studio journal previews.
   *
   * Public organizer updates are projected only
   * through authorized publication channels.
   */

  const journalCampaign =
    publicContentAllowed &&
    (
      mirrorPublicJournal ||
      updatesConfigured ||
      process.env.VERCEL_ENV === "production"
    )

      ? {
          ...journal.campaign,

          community: {
            ...journal.campaign.community,

            support: [],

            updates: approvedUpdates,
          },
        }

      : journal.campaign;

  /**
   * Until a consent-aware supporter activity
   * projection is available, never publish
   * source-supplied supporter activity as evidence
   * of actual donations.
   */

  const publicEvidenceCampaign =
    publicRequest &&
    journalCampaign.community

      ? {
          ...journalCampaign,

          community: {
            ...journalCampaign.community,

            support: [],
          },
        }

      : journalCampaign;

  const snapshot =
    publicCampaignSnapshot(
      publicEvidenceCampaign,
      now.toISOString()
    );

  /* ------------------------------------------------------
     5. Verified public funding projection
     ------------------------------------------------------ */

  const campaign = {
    ...snapshot,

    raised:
      funding?.raised ?? 0,

    supporters:
      funding?.gifts ?? 0,

    branding: {
      ...snapshot.branding,

      supporterLabel:
        "recorded gifts",
    },
  };

  /* ------------------------------------------------------
     6. Shared campaign presentation
     ------------------------------------------------------ */

  const canonicalUrl =
    campaignPublicLink(
      slug,
      result.persisted,
      studioRequested
    );

  const originalPresentation =
    toCampaignPresentationV1(
      campaign,
      {
        checkoutReady:
          payment.canCheckout,

        checkoutMode:
          checkout.mode,

        funding,

        details:
          checkout.details,

        purposes:
          [],

        canonicalUrl,

        approvedSponsorOrigins:
          process.env.FF_PUBLIC_SPONSOR_ALLOWED_ORIGINS,

        publicRecord:
          source,
      }
    );

  /* ------------------------------------------------------
     7. Approved organizer contact information
     ------------------------------------------------------ */

  /**
   * Keep existing organizer authorization policies.
   *
   * Local trust may only expose approved records
   * through an explicitly eligible campaign scope.
   */

  const localTrust =
    (
      localTrustEnabled() ||
      hostedPublic
    ) &&
    (
      result.persisted ||
      localUpdatesAllowed
    );

  const localTrustRequestAllowed =
    localTrust &&
    (
      hostedPublic
        ? hostedRequestAllowed
        : localUpdatesAllowed
    );

  const approvedContactScope =
    localTrust ||
    productionContact;

  const contactAuthorized =
    productionContact
      ? productionRequestAllowed
      : localTrustRequestAllowed;

  let contactUnavailable = false;

  const approvedContact =
    publicContentAllowed &&
    approvedContactScope &&
    contactAuthorized

      ? await readApprovedTrust(slug)
          .catch(() => {
            contactUnavailable = true;

            return null;
          })

      : null;

  const information =
    originalPresentation.publicInformation ?? {
      supportEmail: null,
      privacyUrl: null,
      termsUrl: null,
      sponsorInquiryUrl: null,
    };

  /**
   * Approved organizer contact fields remain
   * authoritative within their configured scope.
   *
   * Do not replace failed approval checks with
   * unverified destinations.
   */

  const publicInformation =
    approvedContactScope

      ? {
          ...information,

          supportEmail:
            approvedContact?.supportEmail ??
            null,

          sponsorInquiryUrl:
            approvedContact?.inquiryUrl ??
            null,
        }

      : information;

  /* ------------------------------------------------------
     8. Independent sponsorship inquiry readiness
     ------------------------------------------------------ */

  const productionInquiry =
    result.persisted &&
    productionSponsorshipEnabled(slug) &&
    productionRequestAllowed;

  const sponsorshipAuthorized =
    productionInquiry ||
    localTrustRequestAllowed ||
    canonicalInquiryRequestAllowed(slug, requestHeaders);

  const productionRecognition =
    result.persisted &&
    productionRecognitionEnabled(slug) &&
    productionRequestAllowed;

  const recognitionAuthorized =
    productionRecognition ||
    localTrustRequestAllowed;

  let inquiryUnavailable = false;

  let sponsorsUnavailable = false;

  /**
   * Sponsorship readiness must not depend on
   * whether Stripe payment processing is in
   * test mode, live mode or temporarily unavailable.
   */

  const [
    nativeInquiry,
    recognizedSponsors,
    newsletterConfigured,
  ] = await Promise.all([
    publicContentAllowed &&
    source.capabilities.sponsorships &&
    sponsorshipAuthorized

      ? localInquiryReady(slug)
          .catch(() => {
            inquiryUnavailable = true;

            return false;
          })

      : Promise.resolve(false),

    publicContentAllowed &&
    recognitionAuthorized &&
    source.capabilities.sponsorships &&
    Boolean(source.sponsorship)

      ? readApprovedRecognition(slug)
          .catch(() => {
            sponsorsUnavailable = true;

            return [];
          })

      : Promise.resolve([]),

    publicContentAllowed

      ? newsletterReady(slug)
          .catch(() => false)

      : Promise.resolve(false),
  ]);

  /* ------------------------------------------------------
     9. Final approved presentation
     ------------------------------------------------------ */

  const presentation = {
    ...originalPresentation,

    publicInformation,

    sponsorship: {
      ...originalPresentation.sponsorship,

      inquiryConfigured:
        publicContentAllowed &&
        source.capabilities.sponsorships &&
        (
          nativeInquiry ||
          Boolean(
            publicInformation.sponsorInquiryUrl
          )
        ),
    },
  };

  /**
   * Detail dialogs consume the campaign record
   * as well as the presentation contract.
   *
   * Both must receive the same approved public
   * contact destinations.
   */

  const safeCampaign =
    withPublicContactRecord(
      campaign,
      publicInformation
    );

  /* ------------------------------------------------------
     10. Approved sponsorship publication
     ------------------------------------------------------ */

  const publishedCampaign =
    safeCampaign.sponsorship

      ? (() => {
          const {
            localInquiryEnabled: sourceInquiryFlag,
            ...sponsorship
          } = safeCampaign.sponsorship!;

          void sourceInquiryFlag;

          return {
            ...safeCampaign,

            sponsorship: {
              ...sponsorship,

              recognizedSponsors,

              ...(
                nativeInquiry
                  ? {
                      localInquiryEnabled: true,
                    }
                  : {}
              ),
            },
          };
        })()

      : safeCampaign;

  /* ------------------------------------------------------
     11. Non-blocking campaign availability notices
     ------------------------------------------------------ */

  const publicNotices =
    publicContentAllowed

      ? [
          ...(
            source.capabilities.donations &&
            !funding

              ? [
                  "Verified fundraising totals are not currently available.",
                ]

              : []
          ),

          ...(
            updatesUnavailable
              ? [
                  "Campaign updates are temporarily unavailable.",
                ]
              : []
          ),

          ...(
            contactUnavailable
              ? [
                  "Organizer contact information is temporarily unavailable.",
                ]
              : []
          ),

          ...(
            inquiryUnavailable
              ? [
                  "Sponsorship inquiry availability could not be confirmed.",
                ]
              : []
          ),

          ...(
            sponsorsUnavailable
              ? [
                  "Sponsor recognition is temporarily unavailable.",
                ]
              : []
          ),
        ]

      : [];

  /* ------------------------------------------------------
     12. Public search and discovery metadata
     ------------------------------------------------------ */

  const searchData =
    campaignSearchData(
      publishedCampaign,

      presentation.publicUrl ?? null,

      publicRequest &&
      query.checkout === undefined &&
      campaignIndexingEnabled()
    );

  /* ------------------------------------------------------
     13. Render the approved campaign experience
     ------------------------------------------------------ */

  return (
    <>
      {searchData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: searchData,
          }}
        />
      )}

      {journal.state !== "off" && (
        <aside
          className={journalStyles.banner}
          aria-label="Organizer journal preview"
        >
          <strong>
            Organizer journal preview
          </strong>

          <span>
            {journal.state === "unavailable"

              ? "Updates could not be loaded. Return to Studio and retry."

              : "Studio journal preview · Signed-in organizers only. Public approval is managed separately."}
          </span>

          <a href={`/organizer/${slug}`}>
            Return to Studio →
          </a>
        </aside>
      )}

      {publicNotices.length > 0 && (
        <div
          className={journalStyles.banner}
          aria-label="Campaign information status"
          role="status"
        >
          <strong>
            Campaign information
          </strong>

          {publicNotices.map(notice => (
            <span key={notice}>
              {notice}
            </span>
          ))}
        </div>
      )}

      {publicContentAllowed &&
        payment.isTest &&
        payment.canCheckout && (
          <div
            className={journalStyles.banner}
            aria-label="Stripe test payment disclosure"
            role="status"
          >
            <strong>
              Payment testing · No real money
            </strong>

            <span>
              Use Stripe test card details only.
              Test gifts do not count toward public
              fundraising totals.
            </span>
          </div>
      )}

      <CampaignExperience
        campaign={publishedCampaign}
        presentation={presentation}
        ownerTest={false}
        configuredPaymentMode={checkout.configuredMode ?? undefined}
        view={resolveCampaignView(query.view)}
        studio={
          typeof query.studio === "string"
            ? query.studio
            : undefined
        }
        returned={
          query.checkout === "returned"
        }
        cancelled={
          query.checkout === "cancelled"
        }
        newsletterConfigured={
          newsletterConfigured
        }
      />
    </>
  );
}
