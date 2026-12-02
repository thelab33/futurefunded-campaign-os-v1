import { FinancialReportDenied, financialRequestAllowed, readFinancialReport } from "@/server/organizer/financial-report";
import { ledgerCSV } from "@/server/organizer/financial-report-model";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const privateHeaders={"Cache-Control":"private, no-store, max-age=0","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","Vary":"Cookie"};
const denied=()=>Response.json({error:"Financial workspace unavailable."},{status:404,headers:privateHeaders});
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  if(!financialRequestAllowed(request.headers,slug)) return denied();
  try {
    const format=new URL(request.url).searchParams.get("format");
    if(format!==null&&format!=="csv") return Response.json({error:"Invalid format."},{status:400,headers:privateHeaders});
    const report=await readFinancialReport(slug);
    if(format==="csv") return new Response(ledgerCSV(report),{headers:{...privateHeaders,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":`attachment; filename="futurefunded-${report.environment}-transactions.csv"`}});
    return Response.json(report,{headers:privateHeaders});
  } catch(e) {
    if(e instanceof FinancialReportDenied) return denied();
    console.error("Financial report unavailable; private values withheld.");
    return Response.json({error:"Financial report temporarily unavailable."},{status:503,headers:privateHeaders});
  }
}
