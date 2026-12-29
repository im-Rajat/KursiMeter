import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase-admin";

const SEED_BASE =
  "https://raw.githubusercontent.com/ForPublicOrg/rankyourpolitician/main/data/seed";

interface RawPoliticianMeta {
  id: string;
  name: string;
  stateCode?: string;
  house?: string;
  neutral_summary?: string;
  photo_url?: string | null;
  photo_license?: string | null;
  source_url?: string;
}

interface RawCagReport {
  gov: string;
  report_no?: string;
  year?: number;
  title: string;
  source_url?: string;
  source_name?: string;
  as_of?: string;
}

interface RawCaseEntry {
  politician_id: string;
  declared_total?: number;
  charges?: Array<{
    count?: number;
    law?: string;
    section?: string;
    description?: string;
  }>;
  cases?: Array<{
    status_label?: string;
    court?: string;
    fir_no?: string;
    case_no?: string;
    law?: string;
    sections?: string;
    other_sections?: string;
    charges_framed?: string;
    appeal_filed?: string;
  }>;
  source_url?: string;
  source_name?: string;
  as_of?: string;
}

// 24-hour in-memory cache so we add 0 bytes to Supabase and 0 homepage slowdown
const TTL_MS = 24 * 60 * 60_000;
let cagCache: { data: RawCagReport[]; expiresAt: number } | null = null;
let polMetaCache: {
  byKey: Map<string, RawPoliticianMeta>;
  byId: Map<string, RawPoliticianMeta>;
  expiresAt: number;
} | null = null;
let casesCache: { byId: Map<string, RawCaseEntry>; expiresAt: number } | null = null;

function normKey(name: string, stateCode: string): string {
  return `${(stateCode || "").toUpperCase()}::${name.trim().toLowerCase()}`;
}

async function getCagReports(): Promise<RawCagReport[]> {
  if (cagCache && Date.now() < cagCache.expiresAt) return cagCache.data;
  try {
    const res = await fetch(`${SEED_BASE}/cag_reports.json`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as RawCagReport[];
    cagCache = { data, expiresAt: Date.now() + TTL_MS };
    return data;
  } catch {
    return [];
  }
}

async function getPoliticianMetaMaps() {
  if (polMetaCache && Date.now() < polMetaCache.expiresAt) return polMetaCache;
  try {
    const res = await fetch(`${SEED_BASE}/politicians.json`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const list = (await res.json()) as RawPoliticianMeta[];
    const byKey = new Map<string, RawPoliticianMeta>();
    const byId = new Map<string, RawPoliticianMeta>();
    for (const p of list) {
      byId.set(p.id, p);
      byKey.set(normKey(p.name, p.stateCode || ""), p);
    }
    polMetaCache = { byKey, byId, expiresAt: Date.now() + TTL_MS };
    return polMetaCache;
  } catch {
    return null;
  }
}

async function getCasesMap(): Promise<Map<string, RawCaseEntry> | null> {
  if (casesCache && Date.now() < casesCache.expiresAt) return casesCache.byId;
  try {
    const res = await fetch(`${SEED_BASE}/criminal_cases.json`, {
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const list = (await res.json()) as RawCaseEntry[];
    const byId = new Map<string, RawCaseEntry>();
    for (const c of list) byId.set(c.politician_id, c);
    casesCache = { byId, expiresAt: Date.now() + TTL_MS };
    return byId;
  } catch {
    return null;
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const includeCases = req.nextUrl.searchParams.get("cases") === "1";

  let title = "";
  let stateCode = "";
  let roleCategory = "";
  let entityType = "elected";
  let declaredCasesCount = 0;

  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data } = await sb
      .from("profiles")
      .select("title, state_code, role_category, entity_type, official_record")
      .eq("slug", slug)
      .maybeSingle();
    if (!data) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    title = data.title as string;
    stateCode = (data.state_code as string) || "";
    roleCategory = (data.role_category as string) || "";
    entityType = (data.entity_type as string) || "elected";
    declaredCasesCount = Number(
      (data.official_record as { declaredCasesCount?: number } | null)?.declaredCasesCount ?? 0
    );
  } else {
    return NextResponse.json({
      bio: null,
      photoUrl: null,
      photoLicense: null,
      cagReports: [],
      caseDetail: null,
    });
  }

  // Match CAG reports by state (or Union for MPs)
  const cagGovCode =
    roleCategory === "MP" ? "Union" : stateCode === "OD" ? "OR" : stateCode === "TG" ? "TS" : stateCode;

  const [cagAll, polMaps, casesMap] = await Promise.all([
    getCagReports(),
    entityType === "elected" ? getPoliticianMetaMaps() : Promise.resolve(null),
    includeCases && entityType === "elected" && declaredCasesCount > 0
      ? getCasesMap()
      : Promise.resolve(null),
  ]);

  const cagReports = cagAll
    .filter((r) => r.gov === cagGovCode || (cagGovCode === "OR" && r.gov === "OD") || (cagGovCode === "TS" && r.gov === "TG"))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 5);

  const matchedPol = polMaps
    ? polMaps.byKey.get(normKey(title, stateCode)) ??
      polMaps.byKey.get(normKey(title, stateCode === "OD" ? "OR" : stateCode === "TG" ? "TS" : stateCode)) ??
      null
    : null;

  const caseDetail =
    casesMap && matchedPol ? casesMap.get(matchedPol.id) ?? null : null;

  return NextResponse.json(
    {
      bio: matchedPol?.neutral_summary ?? null,
      photoUrl: matchedPol?.photo_url ?? null,
      photoLicense: matchedPol?.photo_license ?? null,
      cagReports,
      caseDetail,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
