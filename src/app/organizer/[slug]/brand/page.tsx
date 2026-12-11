import { productionCampaignOperationEnabled } from "@/server/organizer/production-publication-policy";
import { campaignPublicLink } from "@/server/campaigns/approved-public-links";
import { LaunchPreview } from "@/components/organizer/LaunchPreview";
import { CampaignPublication } from "@/components/organizer/CampaignPublication";
import { readPrivateConfiguration } from "@/server/organizer/campaign-configuration";
import { campaignMedia } from "@/components/campaign/campaign-media";
import { StudioEditorFrame } from "@/components/organizer/StudioEditorFrame";
import { notFound } from "next/navigation";
import { resolveCampaignView } from "@/domain/campaigns/public-view";
import { CampaignExperience } from "@/components/campaign/CampaignExperience";
import { toCampaignPresentationV1 } from "@/server/campaigns/presentation-adapter";
import { IntegratedCampaignBuilder } from "@/components/organizer/IntegratedCampaignBuilder";
import { CampaignCopyEditor } from "@/components/organizer/CampaignCopyEditor";
import { campaignCopyDefaults, campaignWithDraftCopy } from "@/domain/organizer/campaign-copy";
import { CampaignFlagshipPreview } from "@/components/campaign/CampaignFlagship";
import { CampaignMediaEditor } from "@/components/organizer/CampaignMediaEditor";
import { campaignWithPrivateMedia } from "@/domain/organizer/campaign-media";
import { readPrivateMedia } from "@/server/organizer/campaign-media-draft";
import { getPrivateMediaStorage } from "@/server/organizer/media-storage";
import { CampaignBrandEditor } from "@/components/organizer/CampaignBrandEditor";
import styles from "@/components/organizer/OrganizerStudio.module.css";
import { campaignFromConfiguration } from "@/server/campaigns/public-resolution";
import { getCampaign } from "@/data/campaigns";
import { campaignBrandDefaults, campaignWithDraftBrand } from "@/domain/organizer/campaign-brand";
import { readCampaignBrandDraft } from "@/server/organizer/campaign-brand-draft";
import { readCampaignCopyDraft } from "@/server/organizer/campaign-copy-draft";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { OrganizerAccessError } from "@/server/organizer/dispatch-store";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Brand & Media | FutureFunded", robots: { index: false, follow: false } };

export default async function CampaignBrandPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string; section?: string }>;
}) {
  const { slug } = await params;
  const principal = await requireOrganizerPrincipal(slug);
  if (!principal) notFound();
  const db = getOrganizerDispatchDatabase();
  const production = process.env.VERCEL_ENV === "production";
  const configuration = slug === "connect-atx-elite" && !production ? null : await readPrivateConfiguration(db, slug, principal.actor);
  const bundled = getCampaign(slug);
  if (production && !configuration) notFound();
  const source = configuration ? (bundled ? { ...bundled, organization: configuration.organization_name, headline: configuration.headline, subhead: configuration.summary, goal: Number(configuration.goal_cents) / 100 } : campaignFromConfiguration(slug, configuration, configuration.organization_name)) : bundled;
  if (!source) notFound();

  const workspace = `/organizer/${encodeURIComponent(slug)}`;
  const href = workspace + "/brand";
  const defaults = campaignBrandDefaults(source);
  const wantsPreview = (await searchParams).view === "preview";
  let draft;
  let copy;
  let media;
  try {
    draft = await readCampaignBrandDraft(db, slug, principal.actor);
    if (await getPrivateMediaStorage()) media = await readPrivateMedia({ db, slug, actor: principal.actor });
    copy = await readCampaignCopyDraft(db, slug, principal.actor);
  } catch (error) {
    if (error instanceof OrganizerAccessError && error.code === "forbidden") notFound();
    return <main className={styles.page}><div className={styles.shell}>
      <h1>Brand draft unavailable</h1>
      <a href={href}>Retry loading brand identity</a>
    </div></main>;
  }

  const hasMedia = Boolean(media?.logo.asset || media?.hero.asset);
  if (wantsPreview && (configuration || draft || hasMedia)) {
    const branded = campaignWithDraftBrand(copy ? campaignWithDraftCopy(source, copy) : source, draft ?? defaults);
    const campaign = media ? campaignWithPrivateMedia(branded, media, (slug === "connect-atx-elite" ? draft?.mark === "none" : (draft ?? defaults).mark === "none")) : branded;
    return <StudioEditorFrame slug={slug} organization={source.organization} role={principal.role} active="launch">
      <LaunchPreview controls={<aside aria-label="Publication controls">
        <p className={styles.notice}>Private Preview{!configuration && " · Not Published"}{draft && ` · Saved revision ${draft.revision}`}</p>
        <a href={href}>Back to Brand &amp; Media</a>
        {configuration && <>
          <p>Publishing approves the saved story and colors. Include the reviewed images to use them on the public campaign.</p>
          <CampaignPublication slug={slug} revision={configuration.revision} visibility={configuration.visibility}
            copyRevision={copy?.revision ?? 0} brandRevision={draft?.revision ?? 0} canPublish={principal.role !== "editor" && (!production || configuration.visibility === "published" || productionCampaignOperationEnabled(slug, "publication"))} publishEnabled={!production || productionCampaignOperationEnabled(slug, "publication")}
            publicUrl={campaignPublicLink(slug, true, false)}
            mediaRevisions={media && hasMedia ? { logoRevision: media.logo.revision, heroRevision: media.hero.revision } : undefined} />
        </>}
      </aside>} readinessHref={`${workspace}/launch`} brandHref={href}>
      {slug === "connect-atx-elite" ? <CampaignFlagshipPreview campaign={campaign} showBrand /> : <CampaignExperience campaign={campaign} presentation={toCampaignPresentationV1(campaign, { checkoutReady: false, checkoutMode: "preview", canonicalUrl: null, purposes: [] })} returned={false} cancelled={false} newsletterConfigured={false} studio="private-brand" view={resolveCampaignView((await searchParams).section)} />}
      </LaunchPreview>
    </StudioEditorFrame>;
  }

  return <StudioEditorFrame slug={slug} organization={source.organization} role={principal.role} active="brand">
    <section className={styles.signatureBrandWorkspace} aria-labelledby="campaign-brand-heading">
      <header className={styles.signatureBrandHeader}>
        <div><h1 id="campaign-brand-heading">Brand &amp; Media</h1>
          <p>{source.organization} · Customize your campaign’s visual identity.</p></div>
        <span className={styles.signatureBrandStatus}>{configuration?.visibility === "published" ? "Published" : "Private draft"}</span>
      </header>
        <IntegratedCampaignBuilder flagship={slug === "connect-atx-elite"} campaign={source} presentation={toCampaignPresentationV1(source, { checkoutReady: false, checkoutMode: "preview", canonicalUrl: null, purposes: [] })} brand={draft ?? defaults} copy={copy ?? campaignCopyDefaults(source)} media={media}>
        <CampaignBrandEditor slug={slug} initial={draft ?? { ...defaults, revision: 0 }} hasMark={Boolean(source.media?.logo || media?.logo.asset)} />
        <section><h2>Campaign story</h2><CampaignCopyEditor slug={slug} initial={copy ?? { ...campaignCopyDefaults(source), revision: 0 }} /></section>
        {media ? <CampaignMediaEditor slug={slug} initial={media} accepted={{ logo: source.media?.logo, hero: campaignMedia(source).heroFrames[0] }} /> :
          <p className={styles.notice}>Private image uploads are unavailable in this workspace.</p>}
        </IntegratedCampaignBuilder>

    </section>
  </StudioEditorFrame>;
}
