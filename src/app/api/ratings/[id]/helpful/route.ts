import { NextRequest, NextResponse } from "next/server";
import { toggleHelpfulVote } from "@/lib/repository";
import { attachVoterCookie, extractVoterContext } from "@/lib/request-helpers";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const voter = extractVoterContext(req);
  const result = await toggleHelpfulVote(id, voter.voterHash);
  if (!result) {
    return NextResponse.json({ error: "Review not found" }, { status: 404 });
  }
  const res = NextResponse.json(result);
  return attachVoterCookie(res, voter.token, voter.isNew);
}
