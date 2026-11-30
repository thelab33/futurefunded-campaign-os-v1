import type { Metadata } from "next";
import { TrustPage } from "@/components/trust/TrustPage";
export const metadata: Metadata = { title: "refund-policy | FutureFunded Trust Center", robots: { index: false, follow: false } };
export default function Page(){ return <TrustPage topic="refund-policy" />; }
