import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { clients, projects, tasks, invoices } from "@/db/schema";
export const runtime="nodejs";
export async function GET(){
  const secret=process.env.PORTAL_SECRET||process.env.BETTER_AUTH_SECRET;
  const raw=(await cookies()).get("agencyos_client_portal")?.value||"";
  if(!secret||!raw.includes("."))return NextResponse.json({error:"Portal access required."},{status:401});
  const [payload,signature]=raw.split(".");
  const expected=createHmac("sha256",secret).update(payload).digest("base64url");
  const a=Buffer.from(signature),b=Buffer.from(expected);
  if(a.length!==b.length||!timingSafeEqual(a,b))return NextResponse.json({error:"Invalid portal session."},{status:401});
  let claims:any;try{claims=JSON.parse(Buffer.from(payload,"base64url").toString())}catch{return NextResponse.json({error:"Invalid portal session."},{status:401})}
  if(!claims.exp||claims.exp<Date.now())return NextResponse.json({error:"Portal session expired."},{status:401});
  const [client,projectRows,taskRows,invoiceRows]=await Promise.all([
    db.select({id:clients.id,name:clients.name,business:clients.business}).from(clients).where(and(eq(clients.id,claims.clientId),eq(clients.ownerId,claims.ownerId))).limit(1),
    db.select({id:projects.id,name:projects.name,status:projects.status,dueAt:projects.dueAt}).from(projects).where(and(eq(projects.clientId,claims.clientId),eq(projects.ownerId,claims.ownerId))),
    db.select({id:tasks.id,title:tasks.title,status:tasks.status,dueAt:tasks.dueAt}).from(tasks).innerJoin(projects,eq(tasks.projectId,projects.id)).where(and(eq(projects.clientId,claims.clientId),eq(tasks.ownerId,claims.ownerId))),
    db.select({id:invoices.id,invoiceNumber:invoices.invoiceNumber,description:invoices.description,amount:invoices.amount,status:invoices.status,dueAt:invoices.dueAt}).from(invoices).where(and(eq(invoices.clientId,claims.clientId),eq(invoices.ownerId,claims.ownerId)))
  ]);
  if(!client.length)return NextResponse.json({error:"Client account no longer exists."},{status:404});
  return NextResponse.json({client:client[0],projects:projectRows,tasks:taskRows,invoices:invoiceRows});
}
