import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/moderation";
import { createReport } from "@/lib/repository";
import { attachVoterCookie, extractVoterContext } from "@/lib/request-helpers";

const ReportSchema = z.object({
  ratingId: z.string().min(1).max(80),
  reason: z.enum(["abuse", "defamation", "spam", "doxxing", "wrong_office"]),
  notes: z.string().max(300).optional().default(""),
});

export async function POST(req: NextRequest) {
  const voter = extractVoterContext(req);
  if (!checkRateLimit(`report:${voter.voterHash}`, 15, 10 * 60 * 1000)) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report details" }, { status: 400 });
  }

  const result = await createReport({
    ratingId: parsed.data.ratingId,
    reason: parsed.data.reason,
    notes: parsed.data.notes,
    reporterHash: voter.voterHash,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 409 });
  }

  const res = NextResponse.json(
    {
      ok: true,
      autoHidden: result.autoHidden,
      reportId: result.report.id,
    },
    { status: 201 }
  );
  return attachVoterCookie(res, voter.token, voter.isNew);
}
