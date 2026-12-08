import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { invoices, transactions } from "@/db/schema";
import { requireUser } from "@/lib/session";
export const runtime="nodejs";
export async function PATCH(request:Request,{params}:{params:Promise<{id:string}>}){
 try{
  const owner=await requireUser();const {id}=await params;const {status}=await request.json();
  if(!["draft","sent","paid","overdue","void"].includes(status))return NextResponse.json({error:"Invalid invoice status."},{status:400});
  const rows=await db.select().from(invoices).where(and(eq(invoices.id,id),eq(invoices.ownerId,owner.id))).limit(1);
  if(!rows.length)return NextResponse.json({error:"Invoice not found."},{status:404});
  await db.update(invoices).set({status,paidAt:status==="paid"?new Date():null}).where(eq(invoices.id,id));
  if(status==="paid"){
    const existing=await db.select({id:transactions.id}).from(transactions).where(eq(transactions.invoiceId,id)).limit(1);
    if(!existing.length)await db.insert(transactions).values({id:randomUUID(),ownerId:owner.id,clientId:rows[0].clientId,invoiceId:id,type:"income",category:"Client payment",description:"Payment for "+rows[0].invoiceNumber,amount:rows[0].amount});
  }
  return NextResponse.json({ok:true});
 }catch(e){return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Please sign in.":"Could not update invoice."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500});}
}
