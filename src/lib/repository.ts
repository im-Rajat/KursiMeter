import fs from "fs";
import path from "path";
import crypto from "crypto";
import { AUTO_HIDE_FLAG_THRESHOLD, MIN_VOTES_FOR_RANKING } from "./constants";
import { lookupIndianPincode, type PinLookupResult } from "./pincode";
import { computeGlobalMean, computeProfileStats } from "./scoring";
import { clearNewsSpotlightCache } from "./trending-news";
import { SEED_PROFILES, SEED_RATINGS, SEED_SUBMISSIONS } from "./seed-data";
import { getSupabaseAdmin, isSupabaseConfigured } from "./supabase-admin";
import type {
  CitizenRating,
  DirectoryStats,
  EntityType,
  OfficialRecord,
  OfficialReply,
  ProfileDetail,
  ProfileRecord,
  ProfileSummary,
  PublicRatingView,
  ReportReason,
  ReportRecord,
  ReviewSortOption,
  RoleCategory,
  SortOption,
  SubmissionRecord,
  SubmissionType,
  TenureRecord,
} from "./types";

export { isSupabaseConfigured };

interface StoreData {
  profiles: ProfileRecord[];
  ratings: CitizenRating[];
  helpfulVotes: Record<string, string[]>;
  reports: ReportRecord[];
  submissions: SubmissionRecord[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const STORE_PATH = path.join(DATA_DIR, "kursimeter-store.json");

let memoryStore: StoreData | null = null;

function buildInitialStore(): StoreData {
  return {
    profiles: structuredClone(SEED_PROFILES),
    ratings: structuredClone(SEED_RATINGS),
    helpfulVotes: {},
    reports: [],
    submissions: structuredClone(SEED_SUBMISSIONS),
  };
}

function loadLocalStore(): StoreData {
  if (memoryStore) return memoryStore;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8");
      const parsed = JSON.parse(raw) as StoreData;
      if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.ratings)) {
        memoryStore = parsed;
        return memoryStore;
      }
    }
  } catch {
    // Fall back to fresh seed store
  }
  memoryStore = buildInitialStore();
  return memoryStore;
}

function saveLocalStore(store: StoreData): void {
  memoryStore = store;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // Read-only serverless runtime fallback
  }
}

// ---------------------------------------------------------------------------
// Supabase Row <-> App Type Mappers
// ---------------------------------------------------------------------------

interface DbProfileRow {
  id: string;
  slug: string;
  entity_type: EntityType;
  role_category: RoleCategory;
  title: string;
  subtitle: string;
  party_or_dept: string;
  state: string;
  state_code: string;
  district: string;
  constituency: string | null;
  pin_codes: string[] | null;
  address: string | null;
  official_email: string | null;
  official_portal_url: string | null;
  role_explainer: string;
  cohort_group: string | null;
  is_demo: boolean;
  official_record: OfficialRecord | null;
  official_reply: OfficialReply | null;
  tenures?: DbTenureRow[] | null;
}

interface DbTenureRow {
  id: string;
  profile_id: string;
  holder_name: string;
  term_label: string;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
  source_url: string | null;
}

interface DbRatingRow {
  id: string;
  profile_id: string;
  tenure_id: string | null;
  overall_score: number | string;
  criteria_scores: Record<string, number> | null;
  tags: string[] | null;
  review_text: string | null;
  service_context: string | null;
  voter_hash: string;
  is_verified_citizen: boolean;
  helpful_count: number;
  flag_count: number;
  status: "published" | "flagged" | "hidden";
  created_at: string;
  updated_at: string;
}

const PROFILE_CARD_COLUMNS =
  "id, slug, entity_type, role_category, title, subtitle, party_or_dept, state, state_code, district, constituency, pin_codes, address, official_email, official_portal_url, role_explainer, cohort_group, is_demo, official_record, official_reply";

function mapDbProfile(row: DbProfileRow): ProfileRecord {
  const tenures: TenureRecord[] = (row.tenures ?? [])
    .map((t) => ({
      id: t.id,
      holderName: t.holder_name,
      termLabel: t.term_label,
      startDate: t.start_date,
      endDate: t.end_date,
      isCurrent: t.is_current,
      sourceUrl: t.source_url ?? undefined,
    }))
    .sort((a, b) => Number(b.isCurrent) - Number(a.isCurrent));

  return {
    id: row.id,
    slug: row.slug,
    entityType: row.entity_type,
    roleCategory: row.role_category,
    title: row.title,
    subtitle: row.subtitle,
    partyOrDept: row.party_or_dept,
    state: row.state,
    stateCode: row.state_code,
    district: row.district,
    constituency: row.constituency ?? undefined,
    pinCodes: row.pin_codes ?? [],
    address: row.address ?? undefined,
    officialEmail: row.official_email ?? undefined,
    officialPortalUrl: row.official_portal_url ?? undefined,
    roleExplainer: row.role_explainer,
    cohortGroup: (row.cohort_group as ProfileRecord["cohortGroup"]) ?? undefined,
    isDemo: row.is_demo,
    officialRecord: row.official_record ?? {
      percentile: null,
      cohortLabel: "Public Record",
      metricsUsedCount: 0,
      summaryNote: "No verified metrics linked yet.",
      fields: [],
    },
    officialReply: row.official_reply ?? null,
    tenures,
  };
}

function mapDbRating(row: DbRatingRow): CitizenRating {
  return {
    id: row.id,
    profileId: row.profile_id,
    tenureId: row.tenure_id ?? undefined,
    overallScore: Number(row.overall_score),
    criteriaScores: row.criteria_scores ?? {},
    tags: row.tags ?? [],
    reviewText: row.review_text ?? undefined,
    serviceContext: row.service_context ?? undefined,
    voterHash: row.voter_hash,
    isVerifiedCitizen: row.is_verified_citizen,
    helpfulCount: row.helpful_count,
    flagCount: row.flag_count,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isUpdated: row.updated_at !== row.created_at,
  };
}

// ---------------------------------------------------------------------------
// FAST Cached Metadata (Stats + State/District Dropdowns ONLY - ~100 KB total!)
// ---------------------------------------------------------------------------

interface CachedFacetsMeta {
  directoryStats: DirectoryStats;
  facets: {
    states: string[];
    allDistricts: string[];
    districtsByState: Record<string, string[]>;
    constituenciesByState: Record<string, string[]>;
  };
  globalMean: number;
  expiresAt: number;
}

let metaCache: CachedFacetsMeta | null = null;
let ratingsCache: { list: CitizenRating[]; expiresAt: number } | null = null;

function invalidateCaches() {
  ratingsCache = null;
  if (metaCache) metaCache.expiresAt = 0;
  clearNewsSpotlightCache();
}

async function getPublishedRatingsFast(): Promise<CitizenRating[]> {
  const sb = getSupabaseAdmin();
  if (!sb) return [];
  if (ratingsCache && Date.now() < ratingsCache.expiresAt) {
    return ratingsCache.list;
  }
  const { data, error } = await sb
    .from("ratings")
    .select("*")
    .eq("status", "published")
    .limit(5000);
  if (error) return [];
  const list = ((data as DbRatingRow[]) ?? []).map(mapDbRating);
  ratingsCache = { list, expiresAt: Date.now() + 20_000 };
  return list;
}

async function getMetaFast(): Promise<CachedFacetsMeta | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  if (metaCache && Date.now() < metaCache.expiresAt) return metaCache;

  // Fetch lightweight columns ONLY (state, district, role_category, entity_type) - NO JSON blobs!
  const pageSize = 1000;
  const countRes = await sb.from("profiles").select("*", { count: "exact", head: true });
  const totalCount = countRes.count ?? 0;
  if (totalCount === 0) return null;

  const pagePromises = [];
  for (let offset = 0; offset < totalCount; offset += pageSize) {
    pagePromises.push(
      sb
        .from("profiles")
        .select("state, district, constituency, role_category, entity_type")
        .range(offset, offset + pageSize - 1)
    );
  }
  const [pages, ratingsCountRes, publishedRatings] = await Promise.all([
    Promise.all(pagePromises),
    sb.from("ratings").select("*", { count: "exact", head: true }).eq("status", "published"),
    getPublishedRatingsFast(),
  ]);

  const statesSet = new Set<string>();
  const districtsSet = new Set<string>();
  const districtsByState: Record<string, string[]> = {};
  const constituenciesByState: Record<string, string[]> = {};
  let mpCount = 0;
  let mlaCount = 0;
  let officeCount = 0;
  let totalProfiles = 0;

  for (const res of pages) {
    if (res.error) continue;
    for (const row of (res.data as Array<{
      state: string;
      district: string;
      constituency: string | null;
      role_category: string;
      entity_type: string;
    }>) ?? []) {
      totalProfiles += 1;
      if (row.role_category === "MP") mpCount += 1;
      if (row.role_category === "MLA") mlaCount += 1;
      if (row.entity_type === "office") officeCount += 1;
      statesSet.add(row.state);
      districtsSet.add(`${row.state}:${row.district}`);
      if (!districtsByState[row.state]) districtsByState[row.state] = [];
      if (!districtsByState[row.state].includes(row.district)) {
        districtsByState[row.state].push(row.district);
      }
      if (row.constituency) {
        if (!constituenciesByState[row.state]) constituenciesByState[row.state] = [];
        if (!constituenciesByState[row.state].includes(row.constituency)) {
          constituenciesByState[row.state].push(row.constituency);
        }
      }
    }
  }
  for (const st of Object.keys(districtsByState)) {
    districtsByState[st].sort();
  }
  for (const st of Object.keys(constituenciesByState)) {
    constituenciesByState[st].sort();
  }

  metaCache = {
    directoryStats: {
      totalProfiles,
      mpCount,
      mlaCount,
      officeCount,
      stateCount: statesSet.size,
      districtCount: districtsSet.size,
      totalRatings: ratingsCountRes.count ?? publishedRatings.length,
      minVotesForRanking: MIN_VOTES_FOR_RANKING,
    },
    facets: {
      states: Array.from(statesSet).sort(),
      allDistricts: Array.from(
        new Set(Object.values(districtsByState).flat())
      ).sort(),
      districtsByState,
      constituenciesByState,
    },
    globalMean: computeGlobalMean(publishedRatings),
    expiresAt: Date.now() + 10 * 60_000,
  };
  return metaCache;
}

function toCompactCardSummary(summary: ProfileSummary): ProfileSummary {
  return {
    ...summary,
    roleExplainer: "",
    officialReply: null,
    officialRecord: {
      percentile: summary.officialRecord.percentile,
      cohortLabel: summary.officialRecord.cohortLabel,
      metricsUsedCount: summary.officialRecord.metricsUsedCount,
      summaryNote: "",
      fields: [],
      declaredCasesCount: summary.officialRecord.declaredCasesCount,
    },
    stats: {
      ...summary.stats,
      topTags: summary.stats.topTags.slice(0, 3),
      histogram: [],
      criteriaAverages: [],
    },
  };
}

function toProfileSummary(
  profile: ProfileRecord,
  allPublished: CitizenRating[],
  globalMean: number
): ProfileSummary {
  const profileRatings = allPublished.filter((r) => r.profileId === profile.id);
  const currentTenure =
    profile.tenures.find((t) => t.isCurrent) ?? profile.tenures[0] ?? null;
  return {
    ...profile,
    stats: computeProfileStats(profile, profileRatings, globalMean),
    currentTenure,
  };
}

function sanitizePostgrestSearch(raw: string): string {
  return raw.replace(/[,()*]/g, " ").trim();
}

export interface ListProfilesFilter {
  q?: string;
  entityType?: EntityType | "all";
  state?: string;
  district?: string;
  role?: RoleCategory | "all";
  cohort?: string;
  sort?: SortOption;
  page?: number;
  limit?: number;
  verifiedOnly?: boolean;
  /** Set false on interactive client searches to skip 8,463-row facet scan (~10× faster!) */
  includeMeta?: boolean;
}

export async function listProfiles(filter: ListProfilesFilter = {}) {
  const entityType = filter.entityType ?? "all";
  const role = filter.role ?? "all";
  const sort = filter.sort ?? "trending";
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.min(48, Math.max(1, filter.limit ?? 12));
  const q = (filter.q ?? "").trim();
  const includeMeta = filter.includeMeta !== false;
  let resolvedPin: PinLookupResult | null = null;

  // ---- FAST SUPABASE PATH: Fetch ONLY 12 rows (not 8,463!) ----
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    try {
      const [meta, publishedRatings] = await Promise.all([
        includeMeta ? getMetaFast() : Promise.resolve(metaCache),
        getPublishedRatingsFast(),
      ]);

      const globalMean = meta?.globalMean ?? computeGlobalMean(publishedRatings);
      const filteredRatings = filter.verifiedOnly
        ? publishedRatings.filter((r) => r.isVerifiedCitizen)
        : publishedRatings;

      const buildFilteredQuery = (
        selectCols: string,
        withCount = false,
        overrideLoc?: { state?: string; district?: string; skipQuery?: boolean }
      ) => {
        let qb = sb
          .from("profiles")
          .select(selectCols, withCount ? { count: "exact" } : undefined);
        if (entityType !== "all") qb = qb.eq("entity_type", entityType);
        const effState = overrideLoc?.state ?? (filter.state !== "all" ? filter.state : undefined);
        const effDist =
          overrideLoc?.district ?? (filter.district !== "all" ? filter.district : undefined);
        if (effState) qb = qb.eq("state", effState);
        if (effDist) {
          const safeDist = sanitizePostgrestSearch(effDist);
          // Exact case-insensitive match so "East Delhi" doesn't leak "North East Delhi" / "South East Delhi"
          qb = qb.or(`district.ilike.${safeDist},constituency.ilike.${safeDist}`);
        }
        if (role !== "all") qb = qb.eq("role_category", role);
        if (filter.cohort && filter.cohort !== "all") {
          qb = qb.eq("cohort_group", filter.cohort);
        }
        if (q && !overrideLoc?.skipQuery) {
          if (/^\d{6}$/.test(q)) {
            qb = qb.contains("pin_codes", [q]);
          } else {
            const safe = sanitizePostgrestSearch(q);
            if (safe) {
              qb = qb.or(
                `title.ilike.%${safe}%,district.ilike.%${safe}%,constituency.ilike.%${safe}%,party_or_dept.ilike.%${safe}%,state.ilike.%${safe}%`
              );
            }
          }
        }
        return qb;
      };

      const start = (page - 1) * limit;
      let qb = buildFilteredQuery(PROFILE_CARD_COLUMNS, true);
      if (sort === "record" || sort === "trending") {
        qb = qb.order("official_record->percentile", { ascending: false, nullsFirst: false });
      }
      qb = qb
        .order("entity_type", { ascending: true })
        .order("title", { ascending: true })
        .range(start, start + limit - 1);

      let { data: rows, error, count } = await qb;
      if (error) throw new Error(error.message);

      // FREE India Post API fallback: works for ALL 19,000+ Indian 6-digit PIN codes!
      if ((count ?? 0) === 0 && /^\d{6}$/.test(q)) {
        resolvedPin = await lookupIndianPincode(q);
        if (resolvedPin) {
          // Try exact district first, then state fallback
          let pinQb = buildFilteredQuery(PROFILE_CARD_COLUMNS, true, {
            state: resolvedPin.state,
            district: resolvedPin.district,
            skipQuery: true,
          })
            .order("official_record->percentile", { ascending: false, nullsFirst: false })
            .order("entity_type", { ascending: true })
            .order("title", { ascending: true })
            .range(start, start + limit - 1);
          const pinRes = await pinQb;
          if (!pinRes.error && (pinRes.count ?? 0) > 0) {
            rows = pinRes.data;
            count = pinRes.count;
          } else {
            const stateRes = await buildFilteredQuery(PROFILE_CARD_COLUMNS, true, {
              state: resolvedPin.state,
              skipQuery: true,
            })
              .order("official_record->percentile", { ascending: false, nullsFirst: false })
              .order("entity_type", { ascending: true })
              .order("title", { ascending: true })
              .range(start, start + limit - 1);
            if (!stateRes.error) {
              rows = stateRes.data;
              count = stateRes.count;
            }
          }
        }
      }

      const pageRows = (rows as unknown as DbProfileRow[]) ?? [];
      const profileIds = pageRows.map((r) => r.id);
      const tenuresMap = new Map<string, DbTenureRow[]>();
      if (profileIds.length > 0) {
        const { data: tRows } = await sb
          .from("tenures")
          .select("id, profile_id, holder_name, term_label, start_date, end_date, is_current, source_url")
          .in("profile_id", profileIds);
        for (const t of (tRows as DbTenureRow[]) ?? []) {
          const list = tenuresMap.get(t.profile_id);
          if (list) list.push(t);
          else tenuresMap.set(t.profile_id, [t]);
        }
      }

      const items = pageRows.map((row) =>
        toCompactCardSummary(
          toProfileSummary(
            mapDbProfile({ ...row, tenures: tenuresMap.get(row.id) ?? [] }),
            filteredRatings,
            globalMean
          )
        )
      );

      // Apply rating sort only across fetched items when ratings exist
      if (sort === "top_rated" || sort === "lowest_rated" || sort === "most_reviewed") {
        items.sort((a, b) => {
          if (sort === "top_rated") {
            if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
              return a.stats.meetsRankingThreshold ? -1 : 1;
            }
            return (b.stats.bayesianScore ?? -1) - (a.stats.bayesianScore ?? -1);
          }
          if (sort === "lowest_rated") {
            if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
              return a.stats.meetsRankingThreshold ? -1 : 1;
            }
            return (a.stats.bayesianScore ?? 99) - (b.stats.bayesianScore ?? 99);
          }
          return b.stats.ratingCount - a.stats.ratingCount;
        });
      }

      const total = count ?? items.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));

      return {
        items,
        total,
        page: Math.min(page, totalPages),
        limit,
        totalPages,
        directoryStats: meta
          ? { ...meta.directoryStats, totalRatings: publishedRatings.length }
          : undefined,
        facets: meta?.facets,
        resolvedPin,
        dataSource: "supabase" as const,
      };
    } catch (err) {
      console.error("[KursiMeter] Fast Supabase listProfiles error:", err);
    }
  }

  // ---- LOCAL FALLBACK (offline dev without env vars) ----
  const store = loadLocalStore();
  const allPublished = store.ratings.filter(
    (r) => r.status === "published" && (!filter.verifiedOnly || r.isVerifiedCitizen)
  );
  const globalMean = computeGlobalMean(allPublished);
  const qLower = q.toLowerCase();

  let items = store.profiles.map((p) => toProfileSummary(p, allPublished, globalMean));
  if (entityType !== "all") items = items.filter((p) => p.entityType === entityType);
  if (filter.state && filter.state !== "all") {
    items = items.filter((p) => p.state === filter.state);
  }
  if (filter.district && filter.district !== "all") {
    items = items.filter((p) => p.district === filter.district);
  }
  if (role !== "all") items = items.filter((p) => p.roleCategory === role);
  if (filter.cohort && filter.cohort !== "all") {
    items = items.filter((p) => p.cohortGroup === filter.cohort);
  }
  if (qLower) {
    items = items.filter((p) =>
      [p.title, p.subtitle, p.partyOrDept, p.state, p.district, p.constituency ?? "", p.roleCategory, ...p.pinCodes]
        .join(" ")
        .toLowerCase()
        .includes(qLower)
    );
  }

  items.sort((a, b) => {
    switch (sort) {
      case "top_rated":
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (b.stats.bayesianScore ?? -1) - (a.stats.bayesianScore ?? -1) || b.stats.ratingCount - a.stats.ratingCount;
      case "lowest_rated":
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (a.stats.bayesianScore ?? 99) - (b.stats.bayesianScore ?? 99) || b.stats.ratingCount - a.stats.ratingCount;
      case "most_reviewed":
        return b.stats.ratingCount - a.stats.ratingCount;
      case "record":
        return (b.officialRecord.percentile ?? -1) - (a.officialRecord.percentile ?? -1) || b.stats.ratingCount - a.stats.ratingCount;
      default:
        return b.stats.trendingScore - a.stats.trendingScore || b.stats.ratingCount - a.stats.ratingCount;
    }
  });

  const statesSet = new Set(store.profiles.map((p) => p.state));
  const districtsSet = new Set(store.profiles.map((p) => `${p.state}:${p.district}`));
  const districtsByState: Record<string, string[]> = {};
  for (const p of store.profiles) {
    if (!districtsByState[p.state]) districtsByState[p.state] = [];
    if (!districtsByState[p.state].includes(p.district)) districtsByState[p.state].push(p.district);
  }
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: items.slice(start, start + limit),
    total,
    page: safePage,
    limit,
    totalPages,
    directoryStats: {
      totalProfiles: store.profiles.length,
      mpCount: store.profiles.filter((p) => p.roleCategory === "MP").length,
      mlaCount: store.profiles.filter((p) => p.roleCategory === "MLA").length,
      officeCount: store.profiles.filter((p) => p.entityType === "office").length,
      stateCount: statesSet.size,
      districtCount: districtsSet.size,
      totalRatings: allPublished.length,
      minVotesForRanking: MIN_VOTES_FOR_RANKING,
    },
    facets: {
      states: Array.from(statesSet).sort(),
      allDistricts: Array.from(new Set(store.profiles.map((p) => p.district))).sort(),
      districtsByState,
      constituenciesByState: {},
    },
    dataSource: "local" as const,
  };
}

export async function getSearchIndex() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data } = await sb
      .from("profiles")
      .select("slug, title, role_category, entity_type, state, district, pin_codes")
      .order("title", { ascending: true })
      .limit(1000);
    return {
      v: 1,
      builtAt: new Date().toISOString(),
      count: data?.length ?? 0,
      entries: (data ?? []).map((p) => ({
        slug: p.slug,
        title: p.title,
        role: p.role_category,
        entityType: p.entity_type,
        state: p.state,
        district: p.district,
        pinCodes: p.pin_codes ?? [],
      })),
    };
  }
  const local = loadLocalStore();
  return {
    v: 1,
    builtAt: new Date().toISOString(),
    count: local.profiles.length,
    entries: local.profiles.map((p) => ({
      slug: p.slug,
      title: p.title,
      role: p.roleCategory,
      entityType: p.entityType,
      state: p.state,
      district: p.district,
      pinCodes: p.pinCodes,
    })),
  };
}

export async function getProfileDetail(
  slug: string,
  options: {
    reviewSort?: ReviewSortOption;
    tenureId?: string;
    voterHash?: string;
    page?: number;
    limit?: number;
  } = {}
): Promise<ProfileDetail | null> {
  let profile: ProfileRecord | null = null;
  let profilePublished: CitizenRating[] = [];
  let globalMean = 2.5;
  let usingSupabase = false;

  // ---- FAST SINGLE-ROW SUPABASE LOOKUP ----
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    try {
      const { data: pRow, error } = await sb
        .from("profiles")
        .select(`${PROFILE_CARD_COLUMNS}, tenures(*)`)
        .eq("slug", slug)
        .maybeSingle();

      if (!error && pRow) {
        usingSupabase = true;
        profile = mapDbProfile(pRow as unknown as DbProfileRow);
        const [{ data: rRows }, meta] = await Promise.all([
          sb
            .from("ratings")
            .select("*")
            .eq("profile_id", profile.id)
            .eq("status", "published"),
          getMetaFast(),
        ]);
        profilePublished = ((rRows as DbRatingRow[]) ?? []).map(mapDbRating);
        globalMean = meta?.globalMean ?? computeGlobalMean(profilePublished);
      }
    } catch (err) {
      console.error("[KursiMeter] Single profile lookup error:", err);
    }
  }

  if (!profile) {
    const local = loadLocalStore();
    profile = local.profiles.find((p) => p.slug === slug) ?? null;
    if (!profile) return null;
    const allPublished = local.ratings.filter((r) => r.status === "published");
    globalMean = computeGlobalMean(allPublished);
    profilePublished = allPublished.filter((r) => r.profileId === profile!.id);
  }

  const summary = toProfileSummary(profile, profilePublished, globalMean);
  const tenureMap = new Map(profile.tenures.map((t) => [t.id, t.termLabel]));

  const filteredReviews = profilePublished.filter((r) =>
    options.tenureId && options.tenureId !== "all" ? r.tenureId === options.tenureId : true
  );

  const reviewSort = options.reviewSort ?? "recent";
  const sorted = [...filteredReviews].sort((a, b) => {
    switch (reviewSort) {
      case "highest":
        return b.overallScore - a.overallScore;
      case "lowest":
        return a.overallScore - b.overallScore;
      case "helpful":
        return b.helpfulCount - a.helpfulCount || b.updatedAt.localeCompare(a.updatedAt);
      default:
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(50, Math.max(1, options.limit ?? 10));
  const start = (page - 1) * limit;

  const myReportedIds = new Set<string>();
  const myHelpfulIds = new Set<string>();
  let mine: CitizenRating | undefined = options.voterHash
    ? profilePublished.find((r) => r.voterHash === options.voterHash)
    : undefined;

  if (options.voterHash) {
    if (usingSupabase) {
      const sb = getSupabaseAdmin()!;
      const ratingIds = sorted.slice(start, start + limit).map((r) => r.id);
      if (ratingIds.length > 0) {
        const [{ data: hRows }, { data: rRows }] = await Promise.all([
          sb
            .from("rating_helpful")
            .select("rating_id")
            .eq("voter_hash", options.voterHash)
            .in("rating_id", ratingIds),
          sb
            .from("reports")
            .select("rating_id")
            .eq("reporter_hash", options.voterHash)
            .in("rating_id", ratingIds),
        ]);
        for (const h of hRows ?? []) myHelpfulIds.add((h as { rating_id: string }).rating_id);
        for (const rep of rRows ?? [])
          myReportedIds.add((rep as { rating_id: string }).rating_id);
      }
      if (!mine) {
        const { data: myRow } = await sb
          .from("ratings")
          .select("*")
          .eq("profile_id", profile.id)
          .eq("voter_hash", options.voterHash)
          .neq("status", "hidden")
          .maybeSingle();
        if (myRow) mine = mapDbRating(myRow as DbRatingRow);
      }
    } else {
      const local = loadLocalStore();
      for (const rep of local.reports) {
        if (rep.reporterHash === options.voterHash) myReportedIds.add(rep.ratingId);
      }
      for (const [rid, voters] of Object.entries(local.helpfulVotes)) {
        if (voters.includes(options.voterHash)) myHelpfulIds.add(rid);
      }
      if (!mine) {
        mine = local.ratings.find(
          (r) =>
            r.profileId === profile!.id &&
            r.voterHash === options.voterHash &&
            r.status !== "hidden"
        );
      }
    }
  }

  const reviews: PublicRatingView[] = sorted.slice(start, start + limit).map((r) => ({
    id: r.id,
    tenureId: r.tenureId,
    tenureLabel: (r.tenureId && tenureMap.get(r.tenureId)) || "Current Term",
    overallScore: r.overallScore,
    criteriaScores: r.criteriaScores,
    tags: r.tags,
    reviewText: r.reviewText,
    serviceContext: r.serviceContext,
    isVerifiedCitizen: r.isVerifiedCitizen,
    helpfulCount: r.helpfulCount,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    isUpdated: Boolean(r.isUpdated || r.updatedAt !== r.createdAt),
    isMine: Boolean(options.voterHash && r.voterHash === options.voterHash),
    isHelpfulByMe: myHelpfulIds.has(r.id),
    hasReportedByMe: myReportedIds.has(r.id),
  }));

  return {
    ...summary,
    reviews,
    totalPublishedReviews: sorted.length,
    myExistingRating: mine
      ? {
          overallScore: mine.overallScore,
          criteriaScores: mine.criteriaScores,
          tags: mine.tags,
          reviewText: mine.reviewText,
          serviceContext: mine.serviceContext,
          tenureId: mine.tenureId,
        }
      : null,
  };
}

export async function upsertRating(input: {
  slug: string;
  overallScore: number;
  criteriaScores: Record<string, number>;
  tags: string[];
  reviewText?: string;
  serviceContext?: string;
  tenureId?: string;
  voterHash: string;
}): Promise<{ rating: CitizenRating; updated: boolean; detail: ProfileDetail } | null> {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data: pRow, error: pErr } = await sb
      .from("profiles")
      .select("id, tenures(id, is_current)")
      .eq("slug", input.slug)
      .maybeSingle();

    if (!pErr && pRow) {
      const tenureList = (pRow.tenures as Array<{ id: string; is_current: boolean }>) ?? [];
      const resolvedTenure =
        input.tenureId && tenureList.some((t) => t.id === input.tenureId)
          ? input.tenureId
          : tenureList.find((t) => t.is_current)?.id ?? tenureList[0]?.id ?? null;

      const { data: existing } = await sb
        .from("ratings")
        .select("id")
        .eq("profile_id", pRow.id)
        .eq("voter_hash", input.voterHash)
        .maybeSingle();

      const now = new Date().toISOString();
      const payload = {
        profile_id: pRow.id,
        tenure_id: resolvedTenure,
        overall_score: input.overallScore,
        criteria_scores: input.criteriaScores,
        tags: input.tags,
        review_text: input.reviewText || null,
        service_context: input.serviceContext || null,
        voter_hash: input.voterHash,
        status: "published" as const,
        updated_at: now,
      };

      const { data: savedRow, error: upErr } = await sb
        .from("ratings")
        .upsert(payload, { onConflict: "profile_id,voter_hash" })
        .select("*")
        .single();

      if (upErr) throw new Error(`Supabase rating upsert failed: ${upErr.message}`);
      invalidateCaches();
      const detail = (await getProfileDetail(input.slug, { voterHash: input.voterHash }))!;
      return {
        rating: mapDbRating(savedRow as DbRatingRow),
        updated: Boolean(existing),
        detail,
      };
    }
  }

  const store = loadLocalStore();
  const profile = store.profiles.find((p) => p.slug === input.slug);
  if (!profile) return null;

  const now = new Date().toISOString();
  const resolvedTenure =
    input.tenureId && profile.tenures.some((t) => t.id === input.tenureId)
      ? input.tenureId
      : profile.tenures.find((t) => t.isCurrent)?.id ?? profile.tenures[0]?.id;

  const existing = store.ratings.find(
    (r) => r.profileId === profile.id && r.voterHash === input.voterHash
  );

  let saved: CitizenRating;
  let updated = false;
  if (existing) {
    existing.overallScore = input.overallScore;
    existing.criteriaScores = input.criteriaScores;
    existing.tags = input.tags;
    existing.reviewText = input.reviewText || undefined;
    existing.serviceContext = input.serviceContext || undefined;
    existing.tenureId = resolvedTenure;
    existing.updatedAt = now;
    existing.isUpdated = true;
    existing.status = "published";
    saved = existing;
    updated = true;
  } else {
    saved = {
      id: `rat-${crypto.randomUUID().slice(0, 8)}`,
      profileId: profile.id,
      tenureId: resolvedTenure,
      overallScore: input.overallScore,
      criteriaScores: input.criteriaScores,
      tags: input.tags,
      reviewText: input.reviewText || undefined,
      serviceContext: input.serviceContext || undefined,
      voterHash: input.voterHash,
      isVerifiedCitizen: false,
      helpfulCount: 0,
      flagCount: 0,
      status: "published",
      createdAt: now,
      updatedAt: now,
    };
    store.ratings.unshift(saved);
  }

  saveLocalStore(store);
  const detail = (await getProfileDetail(profile.slug, { voterHash: input.voterHash }))!;
  return { rating: saved, updated, detail };
}

export async function toggleHelpfulVote(ratingId: string, voterHash: string) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data: ratingRow } = await sb
      .from("ratings")
      .select("id, helpful_count")
      .eq("id", ratingId)
      .maybeSingle();
    if (ratingRow) {
      const { data: existing } = await sb
        .from("rating_helpful")
        .select("rating_id")
        .eq("rating_id", ratingId)
        .eq("voter_hash", voterHash)
        .maybeSingle();
      let nextCount = Number(ratingRow.helpful_count) || 0;
      let isHelpful = false;
      if (existing) {
        await sb
          .from("rating_helpful")
          .delete()
          .eq("rating_id", ratingId)
          .eq("voter_hash", voterHash);
        nextCount = Math.max(0, nextCount - 1);
      } else {
        await sb
          .from("rating_helpful")
          .insert({ rating_id: ratingId, voter_hash: voterHash });
        nextCount += 1;
        isHelpful = true;
      }
      await sb.from("ratings").update({ helpful_count: nextCount }).eq("id", ratingId);
      invalidateCaches();
      return { ratingId, helpfulCount: nextCount, isHelpful };
    }
  }

  const store = loadLocalStore();
  const rating = store.ratings.find((r) => r.id === ratingId);
  if (!rating) return null;

  const list = store.helpfulVotes[ratingId] ?? [];
  const idx = list.indexOf(voterHash);
  let isHelpful = false;
  if (idx >= 0) {
    list.splice(idx, 1);
    rating.helpfulCount = Math.max(0, rating.helpfulCount - 1);
  } else {
    list.push(voterHash);
    rating.helpfulCount += 1;
    isHelpful = true;
  }
  store.helpfulVotes[ratingId] = list;
  saveLocalStore(store);
  return { ratingId, helpfulCount: rating.helpfulCount, isHelpful };
}

export async function createReport(input: {
  ratingId: string;
  reason: ReportReason;
  notes?: string;
  reporterHash: string;
}) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data: ratingRow } = await sb
      .from("ratings")
      .select("id, flag_count, status")
      .eq("id", input.ratingId)
      .maybeSingle();
    if (ratingRow) {
      const { data: inserted, error } = await sb
        .from("reports")
        .insert({
          rating_id: input.ratingId,
          reason: input.reason,
          notes: input.notes?.trim() || null,
          reporter_hash: input.reporterHash,
        })
        .select("id")
        .single();
      if (error) {
        if (error.code === "23505") {
          return { error: "You have already reported this review" as const };
        }
        throw new Error(error.message);
      }

      const nextFlags = (Number(ratingRow.flag_count) || 0) + 1;
      let autoHidden = false;
      let nextStatus = ratingRow.status as string;
      if (nextFlags >= AUTO_HIDE_FLAG_THRESHOLD && nextStatus === "published") {
        nextStatus = "hidden";
        autoHidden = true;
      } else if (nextStatus === "published") {
        nextStatus = "flagged";
      }
      await sb
        .from("ratings")
        .update({ flag_count: nextFlags, status: nextStatus })
        .eq("id", input.ratingId);
      invalidateCaches();
      return { report: { id: inserted.id }, autoHidden };
    }
  }

  const store = loadLocalStore();
  const rating = store.ratings.find((r) => r.id === input.ratingId);
  if (!rating) return { error: "Rating not found" as const };
  const duplicate = store.reports.some(
    (rep) => rep.ratingId === input.ratingId && rep.reporterHash === input.reporterHash
  );
  if (duplicate) return { error: "You have already reported this review" as const };

  const profile = store.profiles.find((p) => p.id === rating.profileId);
  const report: ReportRecord = {
    id: `rep-${crypto.randomUUID().slice(0, 8)}`,
    ratingId: rating.id,
    profileSlug: profile?.slug ?? "",
    reviewSnippet: (rating.reviewText ?? rating.tags.join(", ")).slice(0, 120),
    reason: input.reason,
    notes: input.notes?.trim() || undefined,
    reporterHash: input.reporterHash,
    status: "open",
    createdAt: new Date().toISOString(),
  };
  store.reports.unshift(report);
  rating.flagCount += 1;
  let autoHidden = false;
  if (rating.flagCount >= AUTO_HIDE_FLAG_THRESHOLD && rating.status === "published") {
    rating.status = "hidden";
    autoHidden = true;
  } else if (rating.status === "published") {
    rating.status = "flagged";
  }
  saveLocalStore(store);
  return { report, autoHidden };
}

export async function createSubmission(input: {
  requestType: SubmissionType;
  title: string;
  roleCategory: RoleCategory;
  state: string;
  district: string;
  jurisdiction: string;
  pinCodes: string[];
  partyOrDept?: string;
  sourceUrl?: string;
  notes?: string;
}) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const { data, error } = await sb
      .from("submission_requests")
      .insert({
        request_type: input.requestType,
        title: input.title,
        role_category: input.roleCategory,
        state: input.state,
        district: input.district,
        jurisdiction: input.jurisdiction,
        pin_codes: input.pinCodes,
        party_or_dept: input.partyOrDept || null,
        source_url: input.sourceUrl || null,
        notes: input.notes || null,
      })
      .select("*")
      .single();
    if (!error && data) {
      return {
        id: data.id,
        requestType: data.request_type,
        title: data.title,
        roleCategory: data.role_category,
        state: data.state,
        district: data.district,
        jurisdiction: data.jurisdiction,
        pinCodes: data.pin_codes ?? [],
        partyOrDept: data.party_or_dept ?? undefined,
        sourceUrl: data.source_url ?? undefined,
        notes: data.notes ?? undefined,
        status: data.status,
        createdAt: data.created_at,
      } as SubmissionRecord;
    }
  }

  const store = loadLocalStore();
  const submission: SubmissionRecord = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.submissions.unshift(submission);
  saveLocalStore(store);
  return submission;
}

export async function getModerationQueue() {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    const [{ data: subs }, { data: reps }, { data: flagged }, { data: recentVotes }] = await Promise.all([
      sb.from("submission_requests").select("*").order("created_at", { ascending: false }).limit(100),
      sb.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
      sb
        .from("ratings")
        .select("*, profiles(title)")
        .in("status", ["flagged", "hidden"])
        .order("updated_at", { ascending: false })
        .limit(100),
      sb
        .from("ratings")
        .select("profile_id, overall_score, updated_at, profiles(title, slug)")
        .gte("updated_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
        .limit(500),
    ]);

    // Brigading / velocity alert: detect 5+ identical extreme (0.0 or 5.0) votes on one chair in 60 min
    const velocityBuckets = new Map<
      string,
      { profileTitle: string; profileSlug: string; score: number; count: number }
    >();
    for (const v of recentVotes ?? []) {
      const score = Number(v.overall_score);
      if (score !== 0 && score !== 5) continue;
      const prof = v.profiles as unknown as { title?: string; slug?: string } | null;
      const key = `${v.profile_id}:${score}`;
      const existing = velocityBuckets.get(key);
      if (existing) existing.count += 1;
      else {
        velocityBuckets.set(key, {
          profileTitle: prof?.title ?? "Unknown",
          profileSlug: prof?.slug ?? "",
          score,
          count: 1,
        });
      }
    }
    const velocityAlerts = Array.from(velocityBuckets.values())
      .filter((x) => x.count >= 5)
      .sort((a, b) => b.count - a.count);

    const submissions = (subs ?? []).map((s) => ({
      id: s.id as string,
      requestType: s.request_type as SubmissionType,
      title: s.title as string,
      roleCategory: s.role_category as RoleCategory,
      state: s.state as string,
      district: s.district as string,
      jurisdiction: s.jurisdiction as string,
      pinCodes: (s.pin_codes as string[]) ?? [],
      sourceUrl: (s.source_url as string | null) ?? undefined,
      notes: (s.notes as string | null) ?? undefined,
      status: s.status as "pending" | "approved" | "rejected",
      createdAt: s.created_at as string,
    }));

    const reports = (reps ?? []).map((r) => ({
      id: r.id as string,
      ratingId: r.rating_id as string,
      profileSlug: "",
      reviewSnippet: (r.notes as string | null) ?? (r.reason as string),
      reason: r.reason as ReportReason,
      notes: (r.notes as string | null) ?? undefined,
      reporterHash: r.reporter_hash as string,
      status: r.status as "open" | "reviewed" | "dismissed",
      createdAt: r.created_at as string,
    }));

    const flaggedRatings = (flagged ?? []).map((r) => ({
      id: r.id as string,
      profileTitle: (r.profiles as { title?: string } | null)?.title ?? "Unknown",
      overallScore: Number(r.overall_score),
      reviewText: (r.review_text as string | null) ?? undefined,
      tags: (r.tags as string[]) ?? [],
      flagCount: Number(r.flag_count) || 0,
      status: r.status as string,
    }));

    return {
      reports,
      submissions,
      flaggedRatings,
      velocityAlerts,
      stats: {
        openReports: reports.filter((r) => r.status === "open").length,
        pendingSubmissions: submissions.filter((s) => s.status === "pending").length,
        hiddenRatings: flaggedRatings.filter((r) => r.status === "hidden").length,
        velocityAlertCount: velocityAlerts.length,
      },
    };
  }

  const store = loadLocalStore();
  const flaggedRatings = store.ratings
    .filter((r) => r.status === "flagged" || r.status === "hidden")
    .map((r) => ({
      ...r,
      profileTitle: store.profiles.find((p) => p.id === r.profileId)?.title ?? "Unknown",
    }));
  return {
    reports: store.reports,
    submissions: store.submissions,
    flaggedRatings,
    velocityAlerts: [] as Array<{
      profileTitle: string;
      profileSlug: string;
      score: number;
      count: number;
    }>,
    stats: {
      openReports: store.reports.filter((r) => r.status === "open").length,
      pendingSubmissions: store.submissions.filter((s) => s.status === "pending").length,
      hiddenRatings: store.ratings.filter((r) => r.status === "hidden").length,
      velocityAlertCount: 0,
    },
  };
}

export async function moderateAction(input: {
  kind: "rating" | "submission" | "report";
  id: string;
  action: "publish" | "hide" | "approve" | "reject" | "dismiss";
}) {
  if (isSupabaseConfigured()) {
    const sb = getSupabaseAdmin()!;
    if (input.kind === "rating") {
      const update =
        input.action === "publish"
          ? { status: "published", flag_count: 0 }
          : { status: "hidden" };
      const { error } = await sb.from("ratings").update(update).eq("id", input.id);
      if (error) return false;
      invalidateCaches();
      return true;
    }
    if (input.kind === "submission") {
      const status = input.action === "approve" ? "approved" : "rejected";
      const { error } = await sb
        .from("submission_requests")
        .update({ status })
        .eq("id", input.id);
      return !error;
    }
    if (input.kind === "report") {
      const status = input.action === "dismiss" ? "dismissed" : "reviewed";
      const { error } = await sb.from("reports").update({ status }).eq("id", input.id);
      return !error;
    }
    return false;
  }

  const store = loadLocalStore();
  if (input.kind === "rating") {
    const r = store.ratings.find((x) => x.id === input.id);
    if (!r) return false;
    r.status = input.action === "publish" ? "published" : "hidden";
    if (input.action === "publish") r.flagCount = 0;
  } else if (input.kind === "submission") {
    const s = store.submissions.find((x) => x.id === input.id);
    if (!s) return false;
    s.status = input.action === "approve" ? "approved" : "rejected";
  } else if (input.kind === "report") {
    const rep = store.reports.find((x) => x.id === input.id);
    if (!rep) return false;
    rep.status = input.action === "dismiss" ? "dismissed" : "reviewed";
  }
  saveLocalStore(store);
  return true;
}
