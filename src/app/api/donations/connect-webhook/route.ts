import { connectedLiveBase, connectedEventSettings } from "@/server/donations/live/connected-runtime";
import { boundedBody, errorResponse, GiftError, json, signedConnectedEvent } from "@/server/donations/live/protocol";
import { processGiftEvent, supportedEvents } from "@/server/donations/live/store";
import { verifyAccount } from "@/server/donations/live/stripe";
export const runtime="nodejs";
export const maxDuration=60;
export async function POST(request:Request){
  try{
    const base=connectedLiveBase();if(!base)throw new GiftError(503,"checkout_disabled","Connected webhook is unavailable.");
    const event=signedConnectedEvent(await boundedBody(request,262144),request.headers.get("stripe-signature"),base.settings.webhookSecret);
    if(!supportedEvents.has(event.type))return json({received:true,outcome:"ignored"});
    const settings=await connectedEventSettings(base,event.account);
    if(!settings)return json({received:true,outcome:"ignored"});
    await verifyAccount(base.settings);
    await verifyAccount(settings);
    return json({received:true,outcome:await processGiftEvent(settings,event)});
  }catch(error){return errorResponse(error);}
}
