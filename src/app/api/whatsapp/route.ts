import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
export const runtime="nodejs";
export async function POST(request:Request) {
  try {
    await requireUser();
    const {to,message}=await request.json();
    if(!process.env.WHATSAPP_ACCESS_TOKEN||!process.env.WHATSAPP_PHONE_NUMBER_ID) return NextResponse.json({error:"WhatsApp Business credentials are not configured."},{status:503});
    const phone=String(to||"").replace(/[^0-9]/g,"");
    const body=String(message||"").trim();
    if(phone.length<10||phone.length>15||!body||body.length>4096) return NextResponse.json({error:"Enter a valid international phone number and message."},{status:400});
    const version=process.env.WHATSAPP_GRAPH_VERSION||"v23.0";
    const response=await fetch(`https://graph.facebook.com/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,{
      method:"POST",headers:{Authorization:`Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,"Content-Type":"application/json"},
      body:JSON.stringify({messaging_product:"whatsapp",recipient_type:"individual",to:phone,type:"text",text:{preview_url:false,body}})
    });
    const data=await response.json();
    if(!response.ok) return NextResponse.json({error:data.error?.message||"WhatsApp delivery failed."},{status:502});
    return NextResponse.json({ok:true,messageId:data.messages?.[0]?.id});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Please sign in.":"Could not send message."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
