import "server-only";
import { sponsorLogoLimit } from "@/domain/organizer/sponsor-recognition";
export function sponsorLogoResponse(bytes:Uint8Array|null) {
  const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin","Content-Security-Policy":"default-src 'none'; sandbox"};
  if (!bytes || !bytes.byteLength || bytes.byteLength>sponsorLogoLimit) return new Response(null,{status:404,headers});
  return new Response(new Uint8Array(bytes),{headers:{...headers,"Content-Type":"image/webp","Content-Length":String(bytes.byteLength)}});
}
