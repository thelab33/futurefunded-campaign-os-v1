import { CampaignConfigurationForm } from "@/components/organizer/CampaignConfigurationForm";
import { readPrivateConfiguration } from "@/server/organizer/campaign-configuration";
import { StudioEditorFrame } from "@/components/organizer/StudioEditorFrame";
import { CampaignFlagshipPreview } from "@/components/campaign/CampaignFlagship";
import { OrganizerAccessError } from "@/server/organizer/dispatch-store";
import { notFound } from "next/navigation";
import { readStudioCampaign } from "@/server/campaigns/public-resolution";
import { campaignCopyDefaults, campaignWithDraftCopy } from "@/domain/organizer/campaign-copy";
import { requireOrganizerPrincipal } from "@/server/organizer/studio-session";
import { getOrganizerDispatchDatabase } from "@/server/organizer/dispatch-database";
import { readCampaignCopyDraft } from "@/server/organizer/campaign-copy-draft";
import { CampaignCopyEditor } from "@/components/organizer/CampaignCopyEditor";
import styles from "@/components/organizer/OrganizerStudio.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Campaign Identity & Story | FutureFunded", robots: { index: false, follow: false } };

export default async function CampaignIdentityPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { slug } = await params;
  const principal = await requireOrganizerPrincipal(slug);
  if (!principal) notFound();
  const source = await readStudioCampaign(slug, principal.actor);
  if (!source) notFound();

  const database = getOrganizerDispatchDatabase();
  const draft = await readCampaignCopyDraft(database, slug, principal.actor)
    .catch(error => {
      if (error instanceof OrganizerAccessError && error.code === "forbidden") notFound();
      return undefined;
    });
  const href = `/organizer/${encodeURIComponent(slug)}/identity`;
  if (draft === undefined) return <main className={styles.page}><div className={styles.shell}>
    <h1>Campaign draft unavailable</h1>
    <p>Return to Studio and try again.</p>
    <a href={href}>Retry loading campaign copy</a>
    <a href={`/organizer/${slug}`}>Back to Studio</a>
  </div></main>;

  if ((await searchParams).view === "preview" && draft) {
    const campaign = campaignWithDraftCopy(source, draft);
    return <>
      <aside className={styles.privatePreviewBar} aria-label="Private preview">
        <p className={styles.notice}>Private preview · Not published · Saved revision {draft.revision}</p>
        <a href={href}>Back to Campaign Identity &amp; Story</a>
        <a href={`/c/${encodeURIComponent(slug)}#program-story`}>View public campaign</a>
      </aside>
      <CampaignFlagshipPreview campaign={campaign} />
    </>;
  }

  const configuration = (slug !== "connect-atx-elite" || process.env.VERCEL_ENV === "production") ? await readPrivateConfiguration(database, slug, principal.actor) : null;
  return <StudioEditorFrame slug={slug} organization={source.organization} role={principal.role} active="identity">
    <section className={styles.signatureIdentity} aria-labelledby="campaign-copy-heading">
      <header className={styles.identityHeader}><div><p>CAMPAIGN CREATION</p><h1 id="campaign-copy-heading">Campaign Studio</h1><p>{source.organization} · Shape your message and tell your story.</p></div><a href={`/organizer/${encodeURIComponent(slug)}/brand`}>Brand &amp; Media →</a></header>
      <p className={styles.identityNotice}>Private story edits do not change published copy. Save your draft before reviewing the full campaign.</p>
        <CampaignCopyEditor signature slug={slug} initial={draft ?? { ...campaignCopyDefaults(source), revision: 0 }} />
        {configuration && <details className={styles.identitySettings}><summary>Campaign settings · Name, goal &amp; initial copy</summary><CampaignConfigurationForm slug={slug} revision={configuration.revision} published={configuration.visibility === "published"}
          initial={{ campaignName: configuration.display_name, headline: configuration.headline, summary: configuration.summary,
            goalCents: Number(configuration.goal_cents) }} /></details>}
    </section>
  </StudioEditorFrame>;
}
