import {getQualification,postQualification} from "@/server/qualification/service";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
type Context={params:Promise<{slug:string}>};
export async function GET(request:Request,{params}:Context){return getQualification(request,(await params).slug);}
export async function POST(request:Request,{params}:Context){return postQualification(request,(await params).slug);}
