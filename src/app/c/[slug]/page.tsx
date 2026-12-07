import { campaignSearchData } from "@/server/campaigns/public-search-data";
import { resolveCampaignView } from "@/domain/campaigns/public-view";
import { productionRecognitionEnabled, productionSponsorshipEnabled } from "@/server/organizer/production-sponsorship-policy";
import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { productionOrganizerRuntimeConfig } from "@/server/organizer/production-config";
import { hostedPublicOperationsEnabled } from "@/server/organizer/hosted-public-policy";
import { hostedOrganizerPreviewConfig, hostedOrganizerRequestAllowed } from "@/server/organizer/hosted-preview-config";
import type { Metadata } from "next";
import { resolvePublicCampaign } from "@/server/campaigns/public-resolution";
import { headers } from "next/headers";
import { localDispatchPublishingEnabled, localDispatchRequestAllowed } from "@/server/organizer/publication-policy";
import { readApprovedLocalDispatch } from "@/server/organizer/dispatch-store";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { campaignMetadataOrigin, campaignPublicMetadata } from "@/server/campaigns/public-metadata";
import { notFound } from "next/navigation";
import { campaignCheckoutContext } from "@/server/donations/context";
import { ownerCampaignTestReady } from "@/server/qualification/service";
import { newsletterReady } from "@/server/newsletter-store";
import { publicCampaignSnapshot } from "@/domain/campaigns/season-dispatch";
import { campaignIndexingEnabled } from "@/config/site";
import { campaignPublicLink } from "@/server/campaigns/approved-public-links";
import { CampaignExperience } from "@/components/campaign/CampaignExperience";
import { toCampaignPresentationV1 } from "@/server/campaigns/presentation-adapter";
import { localTrustEnabled, readApprovedTrust } from "@/server/organizer/campaign-trust";
import { localInquiryReady } from "@/server/organizer/public-partnership-inquiry";
import { readApprovedRecognition } from "@/server/organizer/sponsor-recognition";
import { withPublicContactRecord } from "@/server/campaigns/public-information";
import { localJournalPreview } from "@/server/campaigns/local-journal";
import journalStyles from "@/components/campaign/CampaignJournalPreview.module.css";
export const dynamic = "force-dynamic";
type Props = {params: Promise<{slug: string}>; searchParams: Promise<{checkout?: string; view?: string|string[]; studio?: string|string[]}>};
export async function generateMetadata({params,searchParams}: Props): Promise<Metadata> {
  const {slug} = await params;
  const result = await resolvePublicCampaign(slug);
  if (result.state !== "published") return { robots: { index: false, follow: false } };
  const { campaign } = result;
  const metadataQuery = await searchParams;
  const previewRequested = metadataQuery.studio !== undefined || metadataQuery.checkout !== undefined;
  const canonical = campaignPublicLink(slug, result.persisted, previewRequested);
  const imageOrigin = canonical ? new URL(canonical).origin : await campaignMetadataOrigin(true);
  return campaignPublicMetadata(campaign, canonical, imageOrigin,
    `/c/${encodeURIComponent(slug)}/social-image`, Boolean(canonical) && campaignIndexingEnabled());
}
export default async function CampaignPage({params,searchParams}: Props) {
  const {slug} = await params;
  const result = await resolvePublicCampaign(slug);
  if (result.state === "unavailable") throw new Error("Campaign lookup unavailable");
  if (result.state !== "published") notFound();
  const source = result.campaign;
  const query = await searchParams;
  const journal = await localJournalPreview(source, query.studio);
  const regularCheckout = query.studio === undefined
    ? await campaignCheckoutContext(slug)
    : { ready: false, mode: "preview" as const, funding: null, details: null };
  const ownerTest = !regularCheckout.ready && query.studio === undefined && result.persisted &&
    source.capabilities.donations && slug === "connect-atx-elite" &&
    await ownerCampaignTestReady(new Request("https://getfuturefunded.com/c/connect-atx-elite", {headers: new Headers(await headers())}), slug);
  // Never project qualification ledger totals into the published campaign.
  const checkout = ownerTest ? {...regularCheckout, ready:true, mode:"test" as const} : regularCheckout;
  const now = new Date();
  // Private preview and public local approval are separate channels.
  const hostedPublic=hostedPublicOperationsEnabled(slug);
  const productionUpdates = result.persisted && productionCampaignOperationEnabled(slug, "updates");
  const productionContact = result.persisted && productionCampaignOperationEnabled(slug, "contact");
  const productionOrigin = productionUpdates || productionContact ? productionOrganizerRuntimeConfig()?.origin : undefined;
  const requestHeaders = await headers();
  const productionRequest = Boolean(productionOrigin && hostedOrganizerRequestAllowed(requestHeaders, productionOrigin));
  const localUpdates=(localDispatchPublishingEnabled(slug)||hostedPublic||productionUpdates)&&journal.state==="off";
  let updatesUnavailable = false;
  const approvedUpdates = localUpdates && query.studio === undefined && (productionUpdates ? productionRequest : checkout.mode === "preview" && !checkout.ready &&
    (hostedPublic ? hostedOrganizerRequestAllowed(await headers(),hostedOrganizerPreviewConfig()!.origin) : localDispatchRequestAllowed(slug, await headers())))
    ? await (async () => readApprovedLocalDispatch(getOrganizerDispatchDatabase(), slug, now))().catch(() => { updatesUnavailable = true; return []; }) : [];
  const journalCampaign = (localUpdates || process.env.VERCEL_ENV === "production")
    ? { ...journal.campaign, community: { ...journal.campaign.community, support: [], updates: approvedUpdates } }
    : journal.campaign;
  // No authenticated, consent-aware supporter activity projection is wired here.
  // A source or preview record is not proof of a real donation or public consent.
  const publicEvidenceCampaign = process.env.NODE_ENV === "production" && journalCampaign.community
    ? { ...journalCampaign, community: { ...journalCampaign.community, support: [] } }
    : journalCampaign;
  const snapshot = publicCampaignSnapshot(publicEvidenceCampaign,now.toISOString());
  // Production records come only from verified ledger projections, never source demo totals.
  const campaign = checkout.funding || process.env.NODE_ENV==="production" ? {
    ...snapshot, raised:checkout.funding?.raised??0, supporters:checkout.funding?.gifts??0,
    branding:{...snapshot.branding,supporterLabel:checkout.funding?.source==="test_payment_ledger"?"test gifts":"recorded gifts"},
  } : snapshot;
  const originalPresentation = toCampaignPresentationV1(campaign,{
    checkoutReady:checkout.ready, checkoutMode:checkout.mode, funding:checkout.funding, details:checkout.details,
    purposes:[], canonicalUrl:campaignPublicLink(slug, result.persisted, query.studio !== undefined),
    approvedSponsorOrigins:process.env.FF_PUBLIC_SPONSOR_ALLOWED_ORIGINS,
    publicRecord:source,
  });
  // In the isolated pilot, only explicitly approved settings can enter public output.
  // An unavailable trust store fails closed for contact and inquiry destinations.
  const localTrust = (localTrustEnabled() || hostedPublic) && (slug === "connect-atx-elite" || result.persisted);
  const approvedContactScope = localTrust || productionContact;
  let contactUnavailable = false;
  const approved = approvedContactScope && (!productionContact || productionRequest) ? await readApprovedTrust(slug).catch(() => { contactUnavailable = true; return null; }) : null;
  const information = originalPresentation.publicInformation ?? {
    supportEmail: null, privacyUrl: null, termsUrl: null, sponsorInquiryUrl: null,
  };
  const publicInformation = approvedContactScope ? {
    ...information,
    supportEmail: approved?.supportEmail ?? null,
    sponsorInquiryUrl: approved?.inquiryUrl ?? null,
  } : information;
  let inquiryUnavailable = false;
  const productionInquiry = result.persisted && productionSponsorshipEnabled(slug) && hostedOrganizerRequestAllowed(requestHeaders, productionOrganizerRuntimeConfig()!.origin);
  const nativeInquiry = query.studio === undefined && (productionInquiry || (localTrust && checkout.mode === "preview" && !checkout.ready))
    && await localInquiryReady(slug).catch(() => { inquiryUnavailable = true; return false; });
  const presentation = { ...originalPresentation, publicInformation,
    sponsorship: { ...originalPresentation.sponsorship, inquiryConfigured: nativeInquiry || Boolean(publicInformation.sponsorInquiryUrl) },
  };
  // The detail dialogs consume the campaign record as well as the presentation.
  const safeCampaign = withPublicContactRecord(campaign, presentation.publicInformation ?? {
    supportEmail: null, privacyUrl: null, termsUrl: null, sponsorInquiryUrl: null,
  });
  let sponsorsUnavailable = false;
  const productionRecognition = productionInquiry && productionRecognitionEnabled(slug);
  const recognizedSponsors = query.studio === undefined && (productionRecognition || (localTrust && checkout.mode === "preview" && !checkout.ready)) && safeCampaign.capabilities.sponsorships && Boolean(safeCampaign.sponsorship)
    ? await readApprovedRecognition(slug).catch(() => { sponsorsUnavailable = true; return []; }) : [];
  // Never retain a source-supplied inquiry flag when runtime readiness is false.
  const publishedCampaign = safeCampaign.sponsorship ? (() => {
    const { localInquiryEnabled: sourceInquiryFlag, ...sponsorship } = safeCampaign.sponsorship!;
    void sourceInquiryFlag;
    return { ...safeCampaign, sponsorship: { ...sponsorship, recognizedSponsors, ...(nativeInquiry ? {localInquiryEnabled:true} : {}) } };
  })() : safeCampaign;
  const publicNotices = query.studio === undefined && journal.state === "off" ? [
    ...(process.env.NODE_ENV === "production" && !checkout.funding ? ["Verified fundraising totals are not currently available. Fundraising progress cannot be confirmed."] : []),
    ...(updatesUnavailable ? ["Campaign updates are temporarily unavailable."] : []),
    ...(contactUnavailable ? ["Organizer contact information is temporarily unavailable."] : []),
    ...(inquiryUnavailable ? ["Sponsorship inquiry availability could not be confirmed."] : []),
    ...(sponsorsUnavailable ? ["Sponsor recognition is temporarily unavailable."] : []),
  ] : [];
  const searchData = campaignSearchData(publishedCampaign, presentation.publicUrl ?? null,
    query.studio === undefined && query.checkout === undefined && campaignIndexingEnabled());
  return <>
    {searchData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: searchData }} />}
    {journal.state !== "off" && <aside className={journalStyles.banner} aria-label="Organizer journal preview">
      <strong>Local organizer preview</strong>
      <span>{journal.state === "unavailable" ? "Updates could not be loaded. Return to Studio and retry." : "Studio journal preview · Signed-in organizers only. Local public approval is managed separately."}</span>
      <a href={`/organizer/${slug}`}>Return to Studio →</a>
    </aside>}
    {publicNotices.length > 0 && <aside className={journalStyles.banner} aria-label="Campaign information status" role="status">
      <strong>Campaign information</strong>
      {publicNotices.map(notice => <span key={notice}>{notice}</span>)}
    </aside>}
    {ownerTest && <aside className={journalStyles.banner} role="status"><strong>Owner payment testing · No real money</strong><span>Use Stripe test card details only. Test gifts do not count toward public fundraising totals.</span></aside>}
    <CampaignExperience campaign={publishedCampaign} presentation={presentation} ownerTest={ownerTest}
    view={resolveCampaignView(query.view)} studio={typeof query.studio === "string" ? query.studio : undefined}
    returned={query.checkout === "returned"} cancelled={query.checkout === "cancelled"}
    newsletterConfigured={journal.state === "off" && query.studio === undefined && await newsletterReady(slug)} />
  </>;
}
