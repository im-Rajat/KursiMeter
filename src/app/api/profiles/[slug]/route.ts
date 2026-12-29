import { NextRequest, NextResponse } from "next/server";
import { getProfileDetail } from "@/lib/repository";
import { attachVoterCookie, extractVoterContext } from "@/lib/request-helpers";
import type { ReviewSortOption } from "@/lib/types";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const sp = req.nextUrl.searchParams;
  const sortRaw = sp.get("reviewSort") || "recent";
  const validSorts = ["recent", "highest", "lowest", "helpful"];
  const reviewSort = (validSorts.includes(sortRaw) ? sortRaw : "recent") as ReviewSortOption;
  const tenureId = sp.get("tenureId") || undefined;
  const page = Number.parseInt(sp.get("page") || "1", 10) || 1;
  const limit = Number.parseInt(sp.get("limit") || "10", 10) || 10;

  const voter = extractVoterContext(req);
  const detail = await getProfileDetail(slug, {
    reviewSort,
    tenureId,
    voterHash: voter.voterHash,
    page,
    limit,
  });

  if (!detail) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const res = NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
  return attachVoterCookie(res, voter.token, voter.isNew);
}
