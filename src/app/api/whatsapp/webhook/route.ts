import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import { db } from "@/db";
import { notifications } from "@/db/schema";
export const runtime="nodejs";
export async function GET(request:Request){
 const url=new URL(request.url),mode=url.searchParams.get("hub.mode"),token=url.searchParams.get("hub.verify_token"),challenge=url.searchParams.get("hub.challenge");
 if(mode==="subscribe"&&token&&process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN&&token===process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN&&challenge)return new Response(challenge,{status:200});
 return NextResponse.json({error:"Webhook verification failed."},{status:403});
}
export async function POST(request:Request){
 const raw=await request.text(),signature=request.headers.get("x-hub-signature-256")||"",secret=process.env.META_APP_SECRET;
 if(!secret||!signature.startsWith("sha256="))return NextResponse.json({error:"Webhook signature configuration missing."},{status:401});
 const expected="sha256="+createHmac("sha256",secret).update(raw).digest("hex");
 const a=Buffer.from(signature),b=Buffer.from(expected);
 if(a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Invalid webhook signature."},{status:401});
 let payload:any;try{payload=JSON.parse(raw)}catch{return NextResponse.json({error:"Invalid JSON."},{status:400})}
 // Acknowledge quickly; only persist inbound messages from the configured business phone number.
 for(const entry of payload.entry||[])for(const change of entry.changes||[]){
  const value=change.value||{},phoneId=value.metadata?.phone_number_id;
  if(process.env.WHATSAPP_PHONE_NUMBER_ID&&phoneId!==process.env.WHATSAPP_PHONE_NUMBER_ID)continue;
  for(const msg of value.messages||[]){
   const sender=String(msg.from||"").replace(/[^0-9]/g,"");
   const type=String(msg.type||"unknown");
   const content=type==="text"?String(msg.text?.body||""):type==="button"?String(msg.button?.text||"Button reply"):type==="interactive"?String(msg.interactive?.button_reply?.title||msg.interactive?.list_reply?.title||"Interactive reply"):"["+type+" message]";
   if(!sender)continue;
   const { user }=await import("@/db/schema");
   const { eq }=await import("drizzle-orm");
   const owners=await db.select({id:user.id}).from(user).where(eq(user.role,"owner")).limit(1);
   for(const owner of owners)await db.insert(notifications).values({id:randomUUID(),ownerId:owner.id,title:"WhatsApp message received",body:(sender+" · "+content).slice(0,1800)});
  }
 }
 return NextResponse.json({received:true});
}
