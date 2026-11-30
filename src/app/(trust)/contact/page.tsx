import type { Metadata } from "next";
import { TrustPage } from "@/components/trust/TrustPage";
export const metadata: Metadata = { title: "contact | FutureFunded Trust Center", robots: { index: false, follow: false } };
export default function Page(){ return <TrustPage topic="contact" />; }
