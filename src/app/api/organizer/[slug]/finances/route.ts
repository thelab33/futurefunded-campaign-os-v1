import { commercialFinanceSetupAllowed } from "@/server/organizer/commercial-finance-access";
import { FinancialReportDenied, financialRequestAllowed, readFinancialReport } from "@/server/organizer/financial-report";
import { ledgerCSV } from "@/server/organizer/financial-report-model";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Vary":"Cookie"};
const denied=()=>Response.json({error:"Financial workspace unavailable."},{status:404,headers:privateHeaders});
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  const setup=()=>Response.json({error:"Verified financial report unavailable. Complete sandbox financial setup.",code:"financial_setup_required"},{status:409,headers:privateHeaders});
  if(!financialRequestAllowed(request.headers,slug)) {
    try { if(await commercialFinanceSetupAllowed(request.headers,slug)) return setup(); } catch { return denied(); }
    return denied();
  }
  try {
    const format=new URL(request.url).searchParams.get("format");
    if(format!==null&&format!=="csv") return Response.json({error:"Invalid format."},{status:400,headers:privateHeaders});
    const report=await readFinancialReport(slug);
    if(format==="csv") return new Response(ledgerCSV(report),{headers:{...privateHeaders,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="futurefunded-${report.environment}-transactions.csv"`}});
    return Response.json(report,{headers:privateHeaders});
  } catch(e) {
    if(e instanceof FinancialReportDenied) {
      try { if(await commercialFinanceSetupAllowed(request.headers,slug)) return setup(); } catch { return denied(); }
      return denied();
    }
    console.error("Financial report unavailable; private values withheld.");
    return Response.json({error:"Financial report temporarily unavailable."},{status:503,headers:privateHeaders});
  }
}

/** Owner-authenticated financial operations. Existing GET and CSV remain unchanged. */
export async function POST(request:Request,{params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;if(!financialRequestAllowed(request.headers,slug))return denied();
 try {
  const {sameOrigin,boundedBody,GiftError}=await import("@/server/connect-payments-sandbox/protocol");
  sameOrigin(request,new URL(request.url).origin);
  if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return Response.json({error:"Use JSON."},{status:415,headers:privateHeaders});
  let value:unknown;try{value=JSON.parse((await boundedBody(request,2048)).toString("utf8"));}catch(error){if(error instanceof GiftError)throw error;return Response.json({error:"Invalid JSON."},{status:400,headers:privateHeaders});}
  const {financialAction,performFinancialAction}=await import("@/server/organizer/financial-operations");
  const result=await performFinancialAction(slug,financialAction(value));return Response.json({ok:true,...result},{headers:privateHeaders});
 }catch(error){
  if(error instanceof FinancialReportDenied)return denied();
  const {GiftError}=await import("@/server/connect-payments-sandbox/protocol");
  if(error instanceof GiftError)return Response.json({ok:false,error:{code:error.code,message:error.message}},{status:error.status,headers:privateHeaders});
  return Response.json({ok:false,error:{code:"financial_operation_unavailable",message:"Check the existing transaction before retrying this operation."}},{status:503,headers:privateHeaders});
 }
}
