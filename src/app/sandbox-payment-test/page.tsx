import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { fixtureEnabled, fixtureSlug } from "@/server/connect-payments-sandbox/test-fixture";
import { testCheckoutContext } from "@/server/connect-payments-sandbox/store";
import { SandboxPaymentTest } from "./SandboxPaymentTest";
export const dynamic = "force-dynamic";
export const metadata = {title:"FutureFunded sandbox payment test",robots:{index:false,follow:false}};
export default async function Page(){
  if(!fixtureEnabled()||(await headers()).get("host")!=="127.0.0.1:3386")notFound();
  const context=await testCheckoutContext(fixtureSlug);
  return <SandboxPaymentTest ready={context.ready}/>;
}
