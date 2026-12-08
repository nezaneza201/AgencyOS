import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, leads, projects, tasks, invoices, transactions, notifications, user } from "@/db/schema";

export const runtime="nodejs";
export async function GET(request:Request) {
  if(!process.env.CRON_SECRET||request.headers.get("authorization")!==`Bearer ${process.env.CRON_SECRET}`) return NextResponse.json({error:"Unauthorized"},{status:401});
  const owners=await db.select({id:user.id}).from(user).where(eq(user.role,"owner"));
  for(const owner of owners) {
    const [l,p,t,i,x]=await Promise.all([
      db.select().from(leads).where(eq(leads.ownerId,owner.id)),
      db.select().from(projects).where(eq(projects.ownerId,owner.id)),
      db.select().from(tasks).where(eq(tasks.ownerId,owner.id)),
      db.select().from(invoices).where(eq(invoices.ownerId,owner.id)),
      db.select().from(transactions).where(eq(transactions.ownerId,owner.id))
    ]);
    const income=x.filter(v=>v.type==="income").reduce((s,v)=>s+Number(v.amount),0);
    const expense=x.filter(v=>v.type==="expense").reduce((s,v)=>s+Number(v.amount),0);
    const overdue=t.filter(v=>v.dueAt&&v.dueAt<new Date()&&v.status!=="done").length;
    const unpaid=i.filter(v=>v.status!=="paid").length;
    await db.insert(notifications).values({id:randomUUID(),ownerId:owner.id,title:"Your NEZA ENZO daily report",body:`Leads: ${l.length} · Projects: ${p.length} · Overdue tasks: ${overdue} · Unpaid invoices: ${unpaid} · Recorded income: ${income.toLocaleString()} RWF · Expenses: ${expense.toLocaleString()} RWF · Net: ${(income-expense).toLocaleString()} RWF.`});
  }
  return NextResponse.json({ok:true,owners:owners.length});
}
