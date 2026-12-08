import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { and, asc, eq, lte } from "drizzle-orm";
import { db } from "@/db";
import { agentTasks, notifications } from "@/db/schema";
import { createEnzoAgent } from "@/lib/agent";
import { sendOwnerWhatsAppNotification } from "@/lib/whatsapp-notify";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (
    !process.env.CRON_SECRET ||
    request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const due = await db
    .select()
    .from(agentTasks)
    .where(
      and(
        eq(agentTasks.status, "queued"),
        eq(agentTasks.requiresApproval, false),
        lte(agentTasks.runAt, new Date()),
      ),
    )
    .orderBy(asc(agentTasks.runAt))
    .limit(5);

  const results: { id: string; status: "completed" | "failed" }[] = [];

  for (const job of due) {
    await db.update(agentTasks).set({ status: "running" }).where(eq(agentTasks.id, job.id));

    try {
      const agent = createEnzoAgent(job.ownerId);
      const result = await agent.generate({
        prompt: `Scheduled task requested by the workspace owner. Do the safe internal research or preparation described below. Do not send external messages or make financial commitments. Report what you completed and what requires owner approval.

Task: ${job.prompt}`,
      });

      await db
        .update(agentTasks)
        .set({ status: "completed", result: result.text, completedAt: new Date() })
        .where(eq(agentTasks.id, job.id));

      await db.insert(notifications).values({
        id: randomUUID(),
        ownerId: job.ownerId,
        title: "ENZO AI completed a task",
        body: result.text.slice(0, 1800),
      });

      try {
        await sendOwnerWhatsAppNotification("ENZO completed: " + result.text.slice(0, 700));
      } catch (error) {
        console.error("WhatsApp notification failed", error);
      }

      results.push({ id: job.id, status: "completed" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Agent run failed";
      await db
        .update(agentTasks)
        .set({ status: "failed", error: message, completedAt: new Date() })
        .where(eq(agentTasks.id, job.id));

      try {
        await sendOwnerWhatsAppNotification("ENZO task failed: " + message.slice(0, 700));
      } catch (notificationError) {
        console.error("WhatsApp failure notification failed", notificationError);
      }

      results.push({ id: job.id, status: "failed" });
    }
  }

  return NextResponse.json({ processed: results.length, results });
}
