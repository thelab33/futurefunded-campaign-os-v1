import {z} from "zod";
export const inquirySchema=z.object({
 requestId:z.string().uuid(),
 name:z.string().trim().min(2).max(100),
 email:z.string().trim().email().max(254).transform(v=>v.toLowerCase()),
 organization:z.string().trim().min(2).max(140),
 organizationType:z.enum(["School or PTA","Team or club","Nonprofit","Church or community","Agency","Other"]),
 purpose:z.enum(["Early access","Agency inquiry","Platform support","Privacy request"]),
 message:z.string().trim().max(1600).default(""),
 consent:z.literal(true),
 website:z.string().max(200).default("")
}).strict().superRefine((v,ctx)=>{
 for(const field of ["name","email","organization"] as const) if(/[\u0000-\u001f\u007f]/u.test(v[field]))ctx.addIssue({code:"custom",path:[field],message:"Remove control characters."});
 if(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(v.message))ctx.addIssue({code:"custom",path:["message"],message:"Remove control characters."});
});
export type InquiryInput=z.infer<typeof inquirySchema>;
export const contactNotice="Use my details to respond to this request. This does not subscribe me to marketing.";
export const noticeVersion="futurefunded-platform-inquiry-v1";
export class InquiryError extends Error{constructor(public status:number,message:string){super(message);}}
export async function readInquiry(request:Request):Promise<InquiryInput>{
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")??""))throw new InquiryError(415,"Submit the form as JSON.");
 if(Number(request.headers.get("content-length")??0)>8192)throw new InquiryError(413,"Your request is too long.");
 const reader=request.body?.getReader();if(!reader)throw new InquiryError(400,"Missing request.");
 const chunks:Uint8Array[]=[];let size=0;
 try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>8192){await reader.cancel();throw new InquiryError(413,"Your request is too long.");}chunks.push(part.value);}}finally{reader.releaseLock();}
 let value:unknown;try{value=JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw new InquiryError(400,"Check the form and try again.");}
 const parsed=inquirySchema.safeParse(value);if(!parsed.success)throw new InquiryError(400,"Enter your name, email, organization, and contact permission.");return parsed.data;
}
