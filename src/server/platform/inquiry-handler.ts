import {inquirySettings,inquiryOriginAllowed} from "./inquiry-config";
import {saveInquiry} from "./inquiry-store";
import {readInquiry,InquiryError} from "./inquiry-protocol";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(status===429?{"Retry-After":"3600"}:{})}});
export async function handleInquiry(request:Request){try{
 const settings=inquirySettings();if(!settings)return json({ok:false,message:"Platform inquiries are not open here yet. Please explore the demo or check back."},503);
 if(!inquiryOriginAllowed(request,settings))return json({ok:false,message:"Submit this request from the FutureFunded homepage."},403);
 const input=await readInquiry(request);
 if(input.website)return json({ok:true,mode:settings.mode,message:"Request received."},202);
 await saveInquiry(settings,input);
 return json({ok:true,mode:settings.mode,reference:input.requestId,message:settings.mode==="local-preview"?"Saved in this local preview. No email was sent and no public request was submitted.":"Your request has been received. We can use the email you provided to follow up."},202);
 }catch(error){if(error instanceof InquiryError)return json({ok:false,message:error.message},error.status);console.error("Platform inquiry could not be stored.");return json({ok:false,message:"Your request could not be saved. Your details are still in the form; please try again."},503);}}
