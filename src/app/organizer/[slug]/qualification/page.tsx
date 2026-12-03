import {notFound} from "next/navigation";
import Link from "next/link";
import {requireOrganizerPrincipal} from "@/server/organizer/studio-session";
import {QualificationPanel} from "@/components/organizer/QualificationPanel";
export const dynamic="force-dynamic";
export const metadata={title:"Financial qualification · FutureFunded",robots:{index:false,follow:false},referrer:"no-referrer"};
export default async function Page({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{attempt?:string}>}){
 const {slug}=await params,query=await searchParams,principal=await requireOrganizerPrincipal(slug);if(!principal||principal.role!=="owner")notFound();
 return <main style={{maxWidth:1000,margin:"40px auto",padding:24}}><Link href={`/organizer/${encodeURIComponent(slug)}`}>Back to Organizer Studio</Link><h1>Financial qualification</h1><QualificationPanel slug={slug} initialAttempt={query.attempt??""}/></main>;
}
