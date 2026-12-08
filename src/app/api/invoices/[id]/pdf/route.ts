import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { db } from "@/db";
import { invoices, clients } from "@/db/schema";
import { requireUser } from "@/lib/session";

export const runtime="nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  try {
    const owner=await requireUser(); const {id}=await params;
    const rows=await db.select({invoice:invoices,client:clients}).from(invoices).innerJoin(clients,eq(invoices.clientId,clients.id)).where(and(eq(invoices.id,id),eq(invoices.ownerId,owner.id))).limit(1);
    if(!rows.length) return NextResponse.json({error:"Invoice not found"},{status:404});
    const {invoice,client}=rows[0];
    const pdf=await PDFDocument.create(); const page=pdf.addPage([595,842]); const font=await pdf.embedFont(StandardFonts.Helvetica); const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
    page.drawText("NEZA ENZO",{x:48,y:780,size:23,font:bold,color:rgb(.08,.32,.23)});
    page.drawText("INVOICE",{x:430,y:782,size:18,font:bold});
    page.drawText(invoice.invoiceNumber,{x:430,y:755,size:10,font});
    page.drawText(`Bill to: ${client.name}`,{x:48,y:710,size:12,font:bold});
    page.drawText(client.business||"",{x:48,y:692,size:10,font});
    page.drawText(client.email||client.phone||"",{x:48,y:675,size:10,font});
    page.drawText("Description",{x:48,y:610,size:11,font:bold});
    page.drawText(invoice.description.slice(0,90),{x:48,y:582,size:11,font});
    page.drawText("Amount",{x:410,y:610,size:11,font:bold});
    page.drawText(`RWF ${Number(invoice.amount).toLocaleString()}`,{x:410,y:582,size:12,font:bold});
    page.drawLine({start:{x:48,y:560},end:{x:545,y:560},thickness:1,color:rgb(.8,.85,.82)});
    page.drawText("Total due",{x:350,y:525,size:12,font:bold});
    page.drawText(`RWF ${Number(invoice.amount).toLocaleString()}`,{x:440,y:525,size:14,font:bold,color:rgb(.08,.32,.23)});
    page.drawText(`Status: ${invoice.status.toUpperCase()}`,{x:48,y:485,size:10,font});
    page.drawText(`Issued: ${invoice.issuedAt.toLocaleDateString()}`,{x:48,y:466,size:10,font});
    if(invoice.dueAt) page.drawText(`Due: ${invoice.dueAt.toLocaleDateString()}`,{x:48,y:447,size:10,font});
    page.drawText("Thank you for choosing NEZA ENZO.",{x:48,y:100,size:11,font,color:rgb(.3,.4,.35)});
    const bytes=await pdf.save();
    return new Response(new Uint8Array(bytes),{headers:{"Content-Type":"application/pdf","Content-Disposition": `inline; filename="${invoice.invoiceNumber}.pdf"`,"Cache-Control":"private, no-store"}});
  } catch(e) { return NextResponse.json({error:e instanceof Error&&e.message==="UNAUTHORIZED"?"Please sign in.":"Could not generate invoice."},{status:e instanceof Error&&e.message==="UNAUTHORIZED"?401:500}); }
}
