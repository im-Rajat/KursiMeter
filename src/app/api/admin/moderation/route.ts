import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminPassword } from "@/lib/moderation";
import { getModerationQueue, moderateAction } from "@/lib/repository";

function isAuthorized(req: NextRequest): boolean {
  const header = req.headers.get("x-admin-password") || "";
  return header.length > 0 && header === getAdminPassword();
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getModerationQueue(), {
    headers: { "Cache-Control": "no-store" },
  });
}

const ActionSchema = z.object({
  kind: z.enum(["rating", "submission", "report"]),
  id: z.string().min(1),
  action: z.enum(["publish", "hide", "approve", "reject", "dismiss"]),
});

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
  }

  const ok = await moderateAction(parsed.data);
  if (!ok) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, queue: await getModerationQueue() });
}
