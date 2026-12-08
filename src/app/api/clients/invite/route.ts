import { NextResponse } from "next/server";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, clientInvites } from "@/db/schema";
import { requireUser } from "@/lib/session";
export const runtime="nodejs";
export async function POST(request:Request){
  try{
    const owner=await requireUser();const {clientId}=await request.json();
    const rows=await db.select({id:clients.id,name:clients.name}).from(clients).where(and(eq(clients.id,String(clientId||"")),eq(clients.ownerId,owner.id))).limit(1);
    if(!rows.length)return NextResponse.json({error:"Client not found."},{status:404});
    const token=randomBytes(32).toString("hex"),expiresAt=new Date(Date.now()+7*86400000);
    await db.insert(clientInvites).values({id:randomUUID(),ownerId:owner.id,clientId:rows[0].id,tokenHash:createHash("sha256").update(token).digest("hex"),expiresAt});
    const url=new URL("/api/portal/accept",process.env.NEXT_PUBLIC_APP_URL||request.url);url.searchParams.set("token",token);
    return NextResponse.json({url:url.toString(),client:rows[0].name,expiresAt});
  }catch(e){return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Please sign in.":"Could not create invite."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500});}
}
