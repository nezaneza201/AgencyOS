import { NextResponse } from "next/server";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { and, eq, isNull, gt } from "drizzle-orm";
import { db } from "@/db";
import { clientInvites } from "@/db/schema";
export const runtime="nodejs";
export async function GET(request:Request){
  const secret=process.env.PORTAL_SECRET||process.env.BETTER_AUTH_SECRET;
  if(!secret)return NextResponse.json({error:"Portal secret is not configured."},{status:503});
  const token=new URL(request.url).searchParams.get("token")||"";
  if(token.length!==64)return NextResponse.json({error:"Invalid invitation."},{status:400});
  const hash=createHash("sha256").update(token).digest("hex");
  const invite=await db.select().from(clientInvites).where(and(eq(clientInvites.tokenHash,hash),isNull(clientInvites.usedAt),gt(clientInvites.expiresAt,new Date()))).limit(1);
  if(!invite.length)return NextResponse.json({error:"This invitation is invalid, expired or already used."},{status:410});
  await db.update(clientInvites).set({usedAt:new Date()}).where(eq(clientInvites.id,invite[0].id));
  const payload=Buffer.from(JSON.stringify({clientId:invite[0].clientId,ownerId:invite[0].ownerId,exp:Date.now()+7*86400000})).toString("base64url");
  const signature=createHmac("sha256",secret).update(payload).digest("base64url");
  const response=NextResponse.redirect(new URL("/portal",request.url));
  response.cookies.set("agencyos_client_portal",payload+"."+signature,{httpOnly:true,secure:new URL(request.url).protocol==="https:",sameSite:"lax",path:"/",maxAge:7*86400});
  return response;
}
