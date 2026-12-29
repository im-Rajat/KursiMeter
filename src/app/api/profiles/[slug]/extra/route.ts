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
  terms_served?: number | null;
  wikidata_qid?: string | null;
  contact?: {
    emails?: string[];
    source_url?: string;
    source_name?: string;
  };
  facts?: Array<{
    field_type?: string;
    value?: string;
    source_url?: string;
    source_name?: string;
  }>;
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

interface RawCentralMinister {
  name: string;
  rank?: string;
  portfolios?: string[];
  state?: string;
  source_url?: string;
  source_name?: string;
}

interface RawStateGov {
  stateCode: string;
  ministers?: Array<{
    name: string;
    rank?: string;
    title?: string;
    portfolios?: string[];
    departments?: string[];
    sourceUrl?: string;
    source_url?: string;
  }>;
}

interface RawDistrictPortal {
  key?: string;
  stateCode?: string;
  district?: string;
  url?: string;
  whosWhoUrl?: string;
  contactUrl?: string;
  phone?: string;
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

interface NewsItem {
  headline: string;
  url: string;
  pubDate: string;
}

const TTL_MS = 24 * 60 * 60_000;
const NEWS_TTL_MS = 12 * 60 * 60_000;

let cagCache: { data: RawCagReport[]; expiresAt: number } | null = null;
let polMetaCache: {
  byKey: Map<string, RawPoliticianMeta>;
  byId: Map<string, RawPoliticianMeta>;
  expiresAt: number;
} | null = null;
let casesCache: { byId: Map<string, RawCaseEntry>; expiresAt: number } | null = null;
let centralGovCache: { byName: Map<string, RawCentralMinister>; expiresAt: number } | null = null;
let stateGovCache: {
  byStateAndName: Map<
    string,
    { rank: string; portfolios: string[]; sourceUrl?: string }
  >;
  expiresAt: number;
} | null = null;
let portalCache: { byKey: Map<string, RawDistrictPortal>; expiresAt: number } | null = null;
const profileNewsCache = new Map<string, { items: NewsItem[]; expiresAt: number }>();

function normName(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}
function normKey(name: string, stateCode: string): string {
  return `${(stateCode || "").toUpperCase()}::${normName(name)}`;
}
function decodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function getCagReports(): Promise<RawCagReport[]> {
  if (cagCache && Date.now() < cagCache.expiresAt) return cagCache.data;
  try {
    const res = await fetch(`${SEED_BASE}/cag_reports.json`, { next: { revalidate: 86400 } });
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
    const res = await fetch(`${SEED_BASE}/politicians.json`, { next: { revalidate: 86400 } });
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
    const res = await fetch(`${SEED_BASE}/criminal_cases.json`, { next: { revalidate: 86400 } });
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

async function getCentralGovMap() {
  if (centralGovCache && Date.now() < centralGovCache.expiresAt) return centralGovCache.byName;
  try {
    const res = await fetch(`${SEED_BASE}/central_government.json`, { next: { revalidate: 86400 } });
    if (!res.ok) return new Map();
    const list = (await res.json()) as RawCentralMinister[];
    const byName = new Map<string, RawCentralMinister>();
    for (const m of list) byName.set(normName(m.name), m);
    centralGovCache = { byName, expiresAt: Date.now() + TTL_MS };
    return byName;
  } catch {
    return new Map();
  }
}

async function getStateGovMap() {
  if (stateGovCache && Date.now() < stateGovCache.expiresAt) {
    return stateGovCache.byStateAndName;
  }
  try {
    const res = await fetch(`${SEED_BASE}/state_government.json`, { next: { revalidate: 86400 } });
    if (!res.ok) return new Map();
    const list = (await res.json()) as RawStateGov[];
    const byStateAndName = new Map<
      string,
      { rank: string; portfolios: string[]; sourceUrl?: string }
    >();
    for (const sg of list) {
      for (const m of sg.ministers ?? []) {
        const portfolios = m.portfolios ?? m.departments ?? [];
        byStateAndName.set(normKey(m.name, sg.stateCode), {
          rank: m.rank || m.title || "Minister",
          portfolios,
          sourceUrl: m.sourceUrl || m.source_url,
        });
      }
    }
    stateGovCache = { byStateAndName, expiresAt: Date.now() + TTL_MS };
    return byStateAndName;
  } catch {
    return new Map();
  }
}

async function getDistrictPortalMap() {
  if (portalCache && Date.now() < portalCache.expiresAt) return portalCache.byKey;
  try {
    const res = await fetch(`${SEED_BASE}/district_portals.json`, { next: { revalidate: 86400 } });
    if (!res.ok) return new Map();
    const obj = (await res.json()) as Record<string, RawDistrictPortal>;
    const byKey = new Map<string, RawDistrictPortal>();
    for (const p of Object.values(obj)) {
      if (p.stateCode && p.district) {
        byKey.set(normKey(p.district, p.stateCode), p);
      }
    }
    portalCache = { byKey, expiresAt: Date.now() + TTL_MS };
    return byKey;
  } catch {
    return new Map();
  }
}

async function getProfileNews(title: string, state: string): Promise<NewsItem[]> {
  const cacheKey = `${title}::${state}`;
  const cached = profileNewsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) return cached.items;

  try {
    const q = encodeURIComponent(`"${title}" ${state}`);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(
      `https://news.google.com/rss/search?q=${q}&hl=en-IN&gl=IN&ceid=IN:en`,
      { signal: controller.signal, next: { revalidate: 43200 } }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    const items: NewsItem[] = [];
    const rx = /<item>([\s\S]*?)<\/item>/g;
    let m: RegExpExecArray | null;
    while ((m = rx.exec(xml)) !== null && items.length < 4) {
      const block = m[1];
      const rawTitle = /<title>([\s\S]*?)<\/title>/.exec(block)?.[1] ?? "";
      const rawLink = /<link>([\s\S]*?)<\/link>/.exec(block)?.[1] ?? "";
      const pubDate = /<pubDate>([\s\S]*?)<\/pubDate>/.exec(block)?.[1] ?? "";
      const headline = decodeXml(rawTitle.replace(/\s*-\s*[^-]+$/, ""));
      if (headline && rawLink) {
        items.push({ headline, url: rawLink.trim(), pubDate: pubDate.trim() });
      }
    }
    profileNewsCache.set(cacheKey, { items, expiresAt: Date.now() + NEWS_TTL_MS });
    return items;
  } catch {
    return [];
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const includeCases = req.nextUrl.searchParams.get("cases") === "1";

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      bio: null,
      photoUrl: null,
      photoLicense: null,
      cagReports: [],
      caseDetail: null,
      ministerInfo: null,
      termsServed: null,
      previousPositions: [],
      allEmails: [],
      wikidataUrl: null,
      districtPortal: null,
      news: [],
    });
  }

  const sb = getSupabaseAdmin()!;
  const { data } = await sb
    .from("profiles")
    .select("title, state, state_code, district, role_category, entity_type, official_record")
    .eq("slug", slug)
    .maybeSingle();
  if (!data) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const title = data.title as string;
  const state = (data.state as string) || "";
  const stateCode = (data.state_code as string) || "";
  const district = (data.district as string) || "";
  const roleCategory = (data.role_category as string) || "";
  const entityType = (data.entity_type as string) || "elected";
  const declaredCasesCount = Number(
    (data.official_record as { declaredCasesCount?: number } | null)?.declaredCasesCount ?? 0
  );

  const altState = stateCode === "OD" ? "OR" : stateCode === "TG" ? "TS" : stateCode;
  const cagGovCode = roleCategory === "MP" ? "Union" : altState;

  const [cagAll, polMaps, centralMap, stateMap, portalMap, news, casesMap] =
    await Promise.all([
      getCagReports(),
      entityType === "elected" ? getPoliticianMetaMaps() : Promise.resolve(null),
      entityType === "elected" ? getCentralGovMap() : Promise.resolve(null),
      entityType === "elected" ? getStateGovMap() : Promise.resolve(null),
      getDistrictPortalMap(),
      getProfileNews(title, state),
      includeCases && entityType === "elected" && declaredCasesCount > 0
        ? getCasesMap()
        : Promise.resolve(null),
    ]);

  const cagReports = cagAll
    .filter(
      (r) =>
        r.gov === cagGovCode ||
        (cagGovCode === "OR" && r.gov === "OD") ||
        (cagGovCode === "TS" && r.gov === "TG")
    )
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .slice(0, 5);

  const matchedPol = polMaps
    ? polMaps.byKey.get(normKey(title, stateCode)) ??
      polMaps.byKey.get(normKey(title, altState)) ??
      null
    : null;

  const centralM = centralMap?.get(normName(title)) ?? null;
  const stateM =
    stateMap?.get(normKey(title, stateCode)) ??
    stateMap?.get(normKey(title, altState)) ??
    null;

  const ministerInfo =
    centralM && (centralM.portfolios?.length ?? 0) > 0
      ? {
          scope: "Union Government",
          rank: centralM.rank || "Union Minister",
          portfolios: centralM.portfolios || [],
          sourceUrl: centralM.source_url,
        }
      : stateM && (stateM.portfolios?.length ?? 0) > 0
        ? {
            scope: `${state} Government`,
            rank: stateM.rank,
            portfolios: stateM.portfolios,
            sourceUrl: stateM.sourceUrl,
          }
        : null;

  const previousPositions = (matchedPol?.facts ?? [])
    .filter((f) => f.field_type === "previous_positions" && f.value)
    .map((f) => f.value!)
    .slice(0, 8);

  const districtPortal =
    portalMap.get(normKey(district, stateCode)) ??
    portalMap.get(normKey(district, altState)) ??
    null;

  const caseDetail =
    casesMap && matchedPol ? casesMap.get(matchedPol.id) ?? null : null;

  return NextResponse.json(
    {
      bio: matchedPol?.neutral_summary ?? null,
      photoUrl: matchedPol?.photo_url ?? null,
      photoLicense: matchedPol?.photo_license ?? null,
      termsServed: matchedPol?.terms_served ?? null,
      previousPositions,
      allEmails: matchedPol?.contact?.emails ?? [],
      wikidataUrl: matchedPol?.wikidata_qid
        ? `https://www.wikidata.org/wiki/${matchedPol.wikidata_qid}`
        : null,
      ministerInfo,
      districtPortal: districtPortal
        ? {
            url: districtPortal.url,
            phone: districtPortal.phone,
            whosWhoUrl: districtPortal.whosWhoUrl,
            contactUrl: districtPortal.contactUrl,
          }
        : null,
      news,
      cagReports,
      caseDetail,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=86400",
      },
    }
  );
}
