import Link from "next/link";
import { readVerifiedOrganizerIdentity } from "@/server/organizer/studio-session";
import { listEnrollments,enrollmentEnabled } from "@/server/platform/enrollment";
import { OrganizerGatewaySignIn } from "@/components/organizer/OrganizerGatewaySignIn";
import { EnrollmentAccept } from "@/components/platform/EnrollmentAccept";
import s from "@/components/platform/PlatformInbox.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Accept customer enrollment | FutureFunded",robots:{index:false,follow:false},referrer:"no-referrer" as const};
export default async function Page(){let identity:Awaited<ReturnType<typeof readVerifiedOrganizerIdentity>>=null;let rows:Awaited<ReturnType<typeof listEnrollments>>=[];let failed=false;try{if(enrollmentEnabled()){identity=await readVerifiedOrganizerIdentity();if(identity)rows=await listEnrollments(identity.email);}}catch{failed=true;}return <main className={s.page}><div className={s.wrap}><h1>Accept your owner invitation</h1><p>Verify your invited email. Acceptance creates a private campaign; it does not enable payments or publish it.</p>{failed||!enrollmentEnabled()?<p>Enrollment unavailable.</p>:!identity?<OrganizerGatewaySignIn callbackURL="/organizer/enrollment"/>:rows.length?rows.map(r=><section className={s.card} key={r.id}><h2>{r.campaign_slug}</h2><EnrollmentAccept id={r.id}/></section>):<p>No pending invitations for this verified account.</p>}<Link href="/organizer">Your organizer workspaces</Link></div></main>;}
