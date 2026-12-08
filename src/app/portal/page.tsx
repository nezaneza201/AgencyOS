"use client";
import {useEffect,useState} from "react";
export default function ClientPortal(){
 const [data,setData]=useState<any>(null),[error,setError]=useState("");
 useEffect(()=>{fetch("/api/portal").then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error);setData(j)}).catch(e=>setError(e.message))},[]);
 return <main style={{maxWidth:900,margin:"50px auto",padding:20,fontFamily:"Arial,sans-serif"}}><p style={{color:"#176b50",fontWeight:700}}>NEZA ENZO · CLIENT PORTAL</p><h1>Project workspace</h1>{error?<p>{error}</p>:!data?<p>Loading your secure workspace…</p>:<><p>Welcome, {data.client.name}</p><h2>Your projects</h2>{data.projects.map((p:any)=><p key={p.id}>{p.name} · {p.status} · {p.dueAt?new Date(p.dueAt).toLocaleDateString():"No due date"}</p>)}<h2>Tasks</h2>{data.tasks.map((t:any)=><p key={t.id}>{t.title} · {t.status}</p>)}<h2>Invoices</h2>{data.invoices.map((i:any)=><p key={i.id}>{i.invoiceNumber} · RWF {Number(i.amount).toLocaleString()} · {i.status}</p>)}</>}</main>
}
