import { NextRequest, NextResponse } from "next/server";
import { listProfiles } from "@/lib/repository";
import type { EntityType, RoleCategory, SortOption } from "@/lib/types";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const entityRaw = sp.get("entityType");
  const entityType: EntityType | "all" =
    entityRaw === "elected" || entityRaw === "office" ? entityRaw : "all";

  const roleRaw = sp.get("role") || "all";
  const validRoles = [
    "MP",
    "MLA",
    "MLC",
    "CORPORATOR",
    "DM",
    "GST",
    "POLICE",
    "MUNICIPAL",
    "OTHER",
    "all",
  ];
  const role = (validRoles.includes(roleRaw) ? roleRaw : "all") as RoleCategory | "all";

  const sortRaw = sp.get("sort") || "trending";
  const validSorts = ["trending", "top_rated", "lowest_rated", "most_reviewed", "record"];
  const sort = (validSorts.includes(sortRaw) ? sortRaw : "trending") as SortOption;

  const page = Number.parseInt(sp.get("page") || "1", 10) || 1;
  const limit = Number.parseInt(sp.get("limit") || "12", 10) || 12;

  const result = await listProfiles({
    q: sp.get("q") || undefined,
    entityType,
    state: sp.get("state") || undefined,
    district: sp.get("district") || undefined,
    role,
    cohort: sp.get("cohort") || undefined,
    sort,
    page,
    limit,
    verifiedOnly: sp.get("verifiedOnly") === "1",
    includeMeta: sp.get("includeMeta") !== "0",
  });

  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
