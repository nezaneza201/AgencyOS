import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, leads, projects, tasks, invoices, transactions, agentTasks, proposals, notifications } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";
export async function GET() {
  try {
    const user = await requireUser();
    const [c,l,p,t,i,x,a] = await Promise.all([
      db.select().from(clients).where(eq(clients.ownerId,user.id)).orderBy(desc(clients.createdAt)).limit(100),
      db.select().from(leads).where(eq(leads.ownerId,user.id)).orderBy(desc(leads.createdAt)).limit(100),
      db.select().from(projects).where(eq(projects.ownerId,user.id)).orderBy(desc(projects.createdAt)).limit(100),
      db.select().from(tasks).where(eq(tasks.ownerId,user.id)).orderBy(desc(tasks.createdAt)).limit(200),
      db.select().from(invoices).where(eq(invoices.ownerId,user.id)).orderBy(desc(invoices.createdAt)).limit(100),
      db.select().from(transactions).where(eq(transactions.ownerId,user.id)).orderBy(desc(transactions.occurredAt)).limit(300),
      db.select().from(agentTasks).where(eq(agentTasks.ownerId,user.id)).orderBy(desc(agentTasks.createdAt)).limit(50)
    ]);
    const income=x.filter(v=>v.type==="income").reduce((s,v)=>s+Number(v.amount),0);
    const expenses=x.filter(v=>v.type==="expense").reduce((s,v)=>s+Number(v.amount),0);
    return NextResponse.json({clients:c,leads:l,projects:p,tasks:t,invoices:i,transactions:x,agentTasks:a,proposals:pr,notifications:n,stats:{income,expenses,net:income-expenses,openLeads:l.filter(v=>!["Won","Lost"].includes(v.stage)).length,overdueTasks:t.filter(v=>v.dueAt&&v.dueAt<new Date()&&v.status!=="done").length}});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Could not load workspace"},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
export async function POST(request:Request) {
  try {
    const user=await requireUser(); const body=await request.json(); const id=randomUUID();
    if(body.kind==="client") await db.insert(clients).values({id,ownerId:user.id,name:String(body.name||"").slice(0,160),business:body.business,phone:body.phone,email:body.email,notes:body.notes});
    else if(body.kind==="lead") await db.insert(leads).values({id,ownerId:user.id,name:String(body.name||"").slice(0,160),business:body.business,contact:body.contact,service:body.service,notes:body.notes,value:String(Number(body.value)||0),stage:"New enquiry"});
    else if(body.kind==="project") await db.insert(projects).values({id,ownerId:user.id,name:String(body.name||"").slice(0,160),clientId:body.clientId||null,description:body.description,budget:String(Number(body.budget)||0),dueAt:body.dueAt?new Date(body.dueAt):null});
    else if(body.kind==="task") await db.insert(tasks).values({id,ownerId:user.id,title:String(body.title||"").slice(0,180),projectId:body.projectId||null,description:body.description,dueAt:body.dueAt?new Date(body.dueAt):null,priority:body.priority||"normal"});
    else if(body.kind==="invoice") {
      const client=await db.select({id:clients.id}).from(clients).where(and(eq(clients.id,String(body.clientId||"")),eq(clients.ownerId,user.id))).limit(1);
      if(!client.length) return NextResponse.json({error:"Choose a client in your workspace."},{status:400});
      const count=await db.select({id:invoices.id}).from(invoices).where(eq(invoices.ownerId,user.id));
      await db.insert(invoices).values({id,ownerId:user.id,clientId:client[0].id,invoiceNumber:"NE-"+String(Date.now()).slice(-8),description:String(body.description||"Services").slice(0,500),amount:String(Number(body.amount)||0),dueAt:body.dueAt?new Date(body.dueAt):null});
    } else if(body.kind==="transaction") await db.insert(transactions).values({id,ownerId:user.id,type:body.type==="expense"?"expense":"income",category:String(body.category||"Other"),description:String(body.description||"Entry").slice(0,200),amount:String(Number(body.amount)||0),occurredAt:body.occurredAt?new Date(body.occurredAt):new Date()});\n    else if(body.kind==="proposal") await db.insert(proposals).values({id,ownerId:user.id,clientId:body.clientId||null,title:String(body.title||"Proposal").slice(0,180),scope:String(body.scope||"").slice(0,8000),amount:String(Number(body.amount)||0),validUntil:body.validUntil?new Date(body.validUntil):null});
    else if(body.kind==="agentTask") await db.insert(agentTasks).values({id,ownerId:user.id,prompt:String(body.prompt||"").slice(0,4000),runAt:body.runAt?new Date(body.runAt):new Date(),requiresApproval:true});
    else return NextResponse.json({error:"Unknown record type"},{status:400});
    return NextResponse.json({ok:true,id});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Could not save record"},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
