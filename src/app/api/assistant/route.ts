import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { createEnzoAgent } from "@/lib/agent";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const prompt = String(body.prompt || "").trim();
    if (!prompt || prompt.length > 6000) return NextResponse.json({ error: "Enter a message under 6,000 characters." }, { status: 400 });
    const agent = createEnzoAgent(user.id);
    const result = await agent.generate({ prompt });
    return NextResponse.json({ text: result.text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Assistant failed";
    return NextResponse.json({ error: message === "UNAUTHORIZED" ? "Please sign in." : message }, { status: message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
