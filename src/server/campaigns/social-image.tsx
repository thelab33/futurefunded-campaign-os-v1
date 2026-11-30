/* ImageResponse uses native image nodes, not next/image components. */
/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { readApprovedCampaignMedia } from "./public-resolution";
import type { Campaign } from "@/domain/campaigns/types";
import { campaignPublicIdentity } from "@/components/campaign/campaign-public-identity";

async function localImage(src: string | undefined): Promise<string | null> {
  const published = src?.match(/^\/c\/([a-z0-9][a-z0-9-]{1,79})\/media\/(logo|hero)\?revision=(\d{1,10})$/);
  if (published) {
    try {
      const bytes = await readApprovedCampaignMedia(published[1], published[2] === "logo" ? "logo" : "hero", Number(published[3]));
      if (!bytes) return null;
      const png = await sharp(bytes).resize(640, 640, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
      return `data:image/png;base64,${png.toString("base64")}`;
    } catch { return null; }
  }
  if (!src || !src.startsWith("/media/") || src.includes("\\") || src.includes("?") || src.includes("#")) return null;
  const base=path.resolve(process.cwd(),"public");const file=path.resolve(base,src.slice(1));
  if (!file.startsWith(base+path.sep)) return null;
  const type: Record<string,string>={".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".avif":"image/avif",".svg":"image/svg+xml"};
  const mime=type[path.extname(file).toLowerCase()];if(!mime)return null;
  try {const data=await readFile(file);return data.length<=8000000?`data:${mime};base64,${data.toString("base64")}`:null} catch {return null}
}
export async function campaignSocialImage(campaign: Campaign) {
  const identity=campaignPublicIdentity(campaign);const [logo,photo]=await Promise.all([localImage(identity.logo?.src),localImage(identity.photo?.src)]);
  return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",background:"#f7f5f1",color:"#1c242c",fontFamily:"sans-serif"}}>
    <div style={{display:"flex",flexDirection:"column",width:photo?"58%":"100%",padding:"42px",justifyContent:"space-between"}}>
      <div style={{display:"flex",alignItems:"center",gap:18}}>{logo&&<img src={logo} alt="" width={72} height={72} style={{objectFit:"contain"}}/>}<div style={{display:"flex",fontSize:26,fontWeight:700}}>{identity.organization}</div></div>
      <div style={{display:"flex",flexDirection:"column",gap:20}}><div style={{width:70,height:7,background:identity.action}}/><div style={{display:"flex",fontSize:48,fontWeight:700,lineHeight:1.08}}>{identity.headline}</div><div style={{display:"flex",fontSize:22,lineHeight:1.3}}>{identity.description}</div></div>
      <div style={{display:"flex",fontSize:18,color:"#4d5863"}}>Campaign information · Powered by FutureFunded</div>
    </div>
    {photo&&<img src={photo} alt="" width={504} height={630} style={{objectFit:"cover",objectPosition:identity.photo?.objectPosition ?? "center"}}/>}
  </div>,{width:1200,height:630,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}

export async function campaignIcon(campaign: Campaign) {
  const identity=campaignPublicIdentity(campaign),logo=await localImage(identity.logo?.src);
  return new ImageResponse(<div style={{display:"flex",width:"100%",height:"100%",alignItems:"center",justifyContent:"center",background:"#ffffff",color:identity.action,fontSize:38,fontWeight:700}}>
    {logo?<img src={logo} alt="" width={56} height={56} style={{objectFit:"contain"}}/>:identity.organization.slice(0,1)}
  </div>,{width:64,height:64,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
