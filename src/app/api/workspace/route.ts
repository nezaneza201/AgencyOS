import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { clients, leads, projects, tasks, invoices, transactions, agentTasks, proposals, notifications } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";
export async function GET() {
  try {
    const owner = await requireUser();
    const [c,l,p,t,i,x,a,pr,n] = await Promise.all([
      db.select().from(clients).where(eq(clients.ownerId,owner.id)).orderBy(desc(clients.createdAt)).limit(100),
      db.select().from(leads).where(eq(leads.ownerId,owner.id)).orderBy(desc(leads.createdAt)).limit(100),
      db.select().from(projects).where(eq(projects.ownerId,owner.id)).orderBy(desc(projects.createdAt)).limit(100),
      db.select().from(tasks).where(eq(tasks.ownerId,owner.id)).orderBy(desc(tasks.createdAt)).limit(200),
      db.select().from(invoices).where(eq(invoices.ownerId,owner.id)).orderBy(desc(invoices.createdAt)).limit(100),
      db.select().from(transactions).where(eq(transactions.ownerId,owner.id)).orderBy(desc(transactions.occurredAt)).limit(300),
      db.select().from(agentTasks).where(eq(agentTasks.ownerId,owner.id)).orderBy(desc(agentTasks.createdAt)).limit(50),
      db.select().from(proposals).where(eq(proposals.ownerId,owner.id)).orderBy(desc(proposals.createdAt)).limit(100),
      db.select().from(notifications).where(eq(notifications.ownerId,owner.id)).orderBy(desc(notifications.createdAt)).limit(50)
    ]);
    const income=x.filter(v=>v.type==="income").reduce((s,v)=>s+Number(v.amount),0);
    const expenses=x.filter(v=>v.type==="expense").reduce((s,v)=>s+Number(v.amount),0);
    return NextResponse.json({clients:c,leads:l,projects:p,tasks:t,invoices:i,transactions:x,agentTasks:a,proposals:pr,notifications:n,stats:{income,expenses,net:income-expenses,openLeads:l.filter(v=>!["Won","Lost"].includes(v.stage)).length,overdueTasks:t.filter(v=>v.dueAt&&v.dueAt<new Date()&&v.status!=="done").length}});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Could not load workspace"},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
export async function POST(request:Request) {
  try {
    const owner=await requireUser(); const body=await request.json(); const id=randomUUID();
    if(body.kind==="client") await db.insert(clients).values({id,ownerId:owner.id,name:String(body.name||"").slice(0,160),business:body.business,phone:body.phone,email:body.email,notes:body.notes});
    else if(body.kind==="lead") await db.insert(leads).values({id,ownerId:owner.id,name:String(body.name||"").slice(0,160),business:body.business,contact:body.contact,service:body.service,notes:body.notes,value:String(Number(body.value)||0),stage:"New enquiry"});
    else if(body.kind==="project") {
      let clientId=body.clientId?String(body.clientId).split("|")[0]:null;
      if(clientId){const ok=await db.select({id:clients.id}).from(clients).where(and(eq(clients.id,clientId),eq(clients.ownerId,owner.id))).limit(1);if(!ok.length)return NextResponse.json({error:"Client not found."},{status:400});}
      await db.insert(projects).values({id,ownerId:owner.id,name:String(body.name||"").slice(0,160),clientId,description:body.description,budget:String(Number(body.budget)||0),dueAt:body.dueAt?new Date(body.dueAt):null});
    }
    else if(body.kind==="task") {
      let projectId=body.projectId?String(body.projectId).split("|")[0]:null;
      if(projectId){const ok=await db.select({id:projects.id}).from(projects).where(and(eq(projects.id,projectId),eq(projects.ownerId,owner.id))).limit(1);if(!ok.length)return NextResponse.json({error:"Project not found."},{status:400});}
      await db.insert(tasks).values({id,ownerId:owner.id,title:String(body.title||"").slice(0,180),projectId,description:body.description,dueAt:body.dueAt?new Date(body.dueAt):null,priority:body.priority||"normal"});
    }
    else if(body.kind==="invoice") {
      const clientId=String(body.clientId||"").split("|")[0];
      const client=await db.select({id:clients.id}).from(clients).where(and(eq(clients.id,clientId),eq(clients.ownerId,owner.id))).limit(1);
      if(!client.length)return NextResponse.json({error:"Choose a client in your workspace."},{status:400});
      const amount=Number(body.amount);
      if(!Number.isFinite(amount)||amount<=0)return NextResponse.json({error:"Enter a valid invoice amount."},{status:400});
      await db.insert(invoices).values({id,ownerId:owner.id,clientId:client[0].id,invoiceNumber:"NE-"+String(Date.now()).slice(-8),description:String(body.description||"Services").slice(0,500),amount:String(amount),dueAt:body.dueAt?new Date(body.dueAt):null});
    }
    else if(body.kind==="transaction") {
      const amount=Number(body.amount);
      if(!Number.isFinite(amount)||amount<=0)return NextResponse.json({error:"Enter a valid amount."},{status:400});
      await db.insert(transactions).values({id,ownerId:owner.id,type:body.type==="expense"?"expense":"income",category:String(body.category||"Other"),description:String(body.description||"Entry").slice(0,200),amount:String(amount),occurredAt:body.occurredAt?new Date(body.occurredAt):new Date()});
    }
    else if(body.kind==="proposal") {
      await db.insert(proposals).values({id,ownerId:owner.id,clientId:body.clientId?String(body.clientId).split("|")[0]:null,title:String(body.title||"Proposal").slice(0,180),scope:String(body.scope||"").slice(0,8000),amount:String(Number(body.amount)||0),validUntil:body.validUntil?new Date(body.validUntil):null});
    }
    else if(body.kind==="agentTask") await db.insert(agentTasks).values({id,ownerId:owner.id,prompt:String(body.prompt||"").slice(0,4000),runAt:body.runAt?new Date(body.runAt):new Date(),requiresApproval:false});
    else return NextResponse.json({error:"Unknown record type"},{status:400});
    return NextResponse.json({ok:true,id});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Unauthorized":"Could not save record"},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}