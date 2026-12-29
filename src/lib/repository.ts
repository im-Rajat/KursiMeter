import fs from "fs";
import path from "path";
import crypto from "crypto";
import { AUTO_HIDE_FLAG_THRESHOLD, MIN_VOTES_FOR_RANKING } from "./constants";
import { computeGlobalMean, computeProfileStats } from "./scoring";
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
    // Fall back to fresh seed store if disk is unavailable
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

// Short TTL cache to keep Supabase Free Tier super snappy
let sbCache: {
  profiles: ProfileRecord[];
  publishedRatings: CitizenRating[];
  expiresAt: number;
} | null = null;

function invalidateSupabaseCache() {
  sbCache = null;
}

async function fetchSupabaseSnapshot(force = false): Promise<{
  profiles: ProfileRecord[];
  publishedRatings: CitizenRating[];
} | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;

  if (!force && sbCache && Date.now() < sbCache.expiresAt) {
    return { profiles: sbCache.profiles, publishedRatings: sbCache.publishedRatings };
  }

  // Paginate profiles and tenures separately in 1,000-row chunks (much faster for 8,000+ rows!)
  const pageSize = 1000;
  const rawProfiles: DbProfileRow[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await sb
      .from("profiles")
      .select(
        "id, slug, entity_type, role_category, title, subtitle, party_or_dept, state, state_code, district, constituency, pin_codes, address, official_email, official_portal_url, role_explainer, cohort_group, is_demo, official_record, official_reply"
      )
      .order("title", { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Supabase profiles error: ${error.message}`);
    const batch = (data as DbProfileRow[]) ?? [];
    rawProfiles.push(...batch);
    if (batch.length < pageSize) break;
  }

  const tenuresByProfile = new Map<string, DbTenureRow[]>();
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await sb
      .from("tenures")
      .select("id, profile_id, holder_name, term_label, start_date, end_date, is_current, source_url")
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Supabase tenures error: ${error.message}`);
    const batch = (data as DbTenureRow[]) ?? [];
    for (const t of batch) {
      const list = tenuresByProfile.get(t.profile_id);
      if (list) list.push(t);
      else tenuresByProfile.set(t.profile_id, [t]);
    }
    if (batch.length < pageSize) break;
  }

  const allProfiles: ProfileRecord[] = rawProfiles.map((row) =>
    mapDbProfile({ ...row, tenures: tenuresByProfile.get(row.id) ?? [] })
  );

  const allRatings: CitizenRating[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await sb
      .from("ratings")
      .select("*")
      .eq("status", "published")
      .range(offset, offset + pageSize - 1);
    if (error) throw new Error(`Supabase ratings error: ${error.message}`);
    const batch = (data as DbRatingRow[]) ?? [];
    for (const row of batch) allRatings.push(mapDbRating(row));
    if (batch.length < pageSize) break;
  }

  sbCache = {
    profiles: allProfiles,
    publishedRatings: allRatings,
    expiresAt: Date.now() + 5 * 60_000,
  };
  return { profiles: allProfiles, publishedRatings: allRatings };
}

async function loadActiveDataset(): Promise<{
  profiles: ProfileRecord[];
  publishedRatings: CitizenRating[];
  source: "supabase" | "local";
}> {
  if (isSupabaseConfigured()) {
    try {
      const snap = await fetchSupabaseSnapshot();
      if (snap && snap.profiles.length > 0) {
        return { ...snap, source: "supabase" };
      }
    } catch (err) {
      console.error("[KursiMeter] Supabase read fallback:", err);
    }
  }
  const local = loadLocalStore();
  return {
    profiles: local.profiles,
    publishedRatings: local.ratings.filter((r) => r.status === "published"),
    source: "local",
  };
}

// ---------------------------------------------------------------------------
// Shared Computation Helpers
// ---------------------------------------------------------------------------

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

function buildStatsAndFacets(
  profiles: ProfileRecord[],
  published: CitizenRating[]
): {
  directoryStats: DirectoryStats;
  facets: {
    states: string[];
    allDistricts: string[];
    districtsByState: Record<string, string[]>;
  };
} {
  const statesSet = new Set(profiles.map((p) => p.state));
  const districtsSet = new Set(profiles.map((p) => `${p.state}:${p.district}`));
  const districtsByState: Record<string, string[]> = {};
  for (const p of profiles) {
    if (!districtsByState[p.state]) districtsByState[p.state] = [];
    if (!districtsByState[p.state].includes(p.district)) {
      districtsByState[p.state].push(p.district);
    }
  }
  for (const st of Object.keys(districtsByState)) {
    districtsByState[st].sort();
  }
  return {
    directoryStats: {
      totalProfiles: profiles.length,
      mpCount: profiles.filter((p) => p.roleCategory === "MP").length,
      mlaCount: profiles.filter((p) => p.roleCategory === "MLA").length,
      officeCount: profiles.filter((p) => p.entityType === "office").length,
      stateCount: statesSet.size,
      districtCount: districtsSet.size,
      totalRatings: published.length,
      minVotesForRanking: MIN_VOTES_FOR_RANKING,
    },
    facets: {
      states: Array.from(statesSet).sort(),
      allDistricts: Array.from(new Set(profiles.map((p) => p.district))).sort(),
      districtsByState,
    },
  };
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
}

export async function listProfiles(filter: ListProfilesFilter = {}) {
  const { profiles, publishedRatings, source } = await loadActiveDataset();
  const filteredRatings = publishedRatings.filter((r) =>
    filter.verifiedOnly ? r.isVerifiedCitizen : true
  );
  const globalMean = computeGlobalMean(filteredRatings);

  const q = (filter.q ?? "").trim().toLowerCase();
  const entityType = filter.entityType ?? "all";
  const role = filter.role ?? "all";
  const sort = filter.sort ?? "trending";
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.min(48, Math.max(1, filter.limit ?? 12));

  let items = profiles.map((p) => toProfileSummary(p, filteredRatings, globalMean));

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
  if (q) {
    items = items.filter((p) => {
      const hay = [
        p.title,
        p.subtitle,
        p.partyOrDept,
        p.state,
        p.district,
        p.constituency ?? "",
        p.roleCategory,
        ...p.pinCodes,
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }

  items.sort((a, b) => {
    switch (sort) {
      case "top_rated":
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (
          (b.stats.bayesianScore ?? -1) - (a.stats.bayesianScore ?? -1) ||
          b.stats.ratingCount - a.stats.ratingCount
        );
      case "lowest_rated":
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (
          (a.stats.bayesianScore ?? 99) - (b.stats.bayesianScore ?? 99) ||
          b.stats.ratingCount - a.stats.ratingCount
        );
      case "most_reviewed":
        return b.stats.ratingCount - a.stats.ratingCount;
      case "record":
        return (
          (b.officialRecord.percentile ?? -1) - (a.officialRecord.percentile ?? -1) ||
          b.stats.ratingCount - a.stats.ratingCount
        );
      case "trending":
      default:
        return (
          b.stats.trendingScore - a.stats.trendingScore ||
          b.stats.ratingCount - a.stats.ratingCount ||
          (b.officialRecord.percentile ?? -1) - (a.officialRecord.percentile ?? -1)
        );
    }
  });

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const { directoryStats, facets } = buildStatsAndFacets(profiles, publishedRatings);

  return {
    items: items.slice(start, start + limit),
    total,
    page: safePage,
    limit,
    totalPages,
    directoryStats,
    facets,
    dataSource: source,
  };
}

export async function getSearchIndex() {
  const { profiles } = await loadActiveDataset();
  return {
    v: 1,
    builtAt: new Date().toISOString(),
    count: profiles.length,
    entries: profiles.map((p) => ({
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
  const { profiles, publishedRatings, source } = await loadActiveDataset();
  const profile = profiles.find((p) => p.slug === slug);
  if (!profile) return null;

  const globalMean = computeGlobalMean(publishedRatings);
  const summary = toProfileSummary(profile, publishedRatings, globalMean);
  const tenureMap = new Map(profile.tenures.map((t) => [t.id, t.termLabel]));

  const profilePublished = publishedRatings.filter((r) => {
    if (r.profileId !== profile.id) return false;
    if (options.tenureId && options.tenureId !== "all") {
      return r.tenureId === options.tenureId;
    }
    return true;
  });

  const reviewSort = options.reviewSort ?? "recent";
  const sorted = [...profilePublished].sort((a, b) => {
    switch (reviewSort) {
      case "highest":
        return b.overallScore - a.overallScore;
      case "lowest":
        return a.overallScore - b.overallScore;
      case "helpful":
        return b.helpfulCount - a.helpfulCount || b.updatedAt.localeCompare(a.updatedAt);
      case "recent":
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
    if (source === "supabase") {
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
            r.profileId === profile.id &&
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
      invalidateSupabaseCache();
      await fetchSupabaseSnapshot(true);
      const detail = (await getProfileDetail(input.slug, { voterHash: input.voterHash }))!;
      return {
        rating: mapDbRating(savedRow as DbRatingRow),
        updated: Boolean(existing),
        detail,
      };
    }
  }

  // Local fallback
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
      invalidateSupabaseCache();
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
      invalidateSupabaseCache();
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
    const [{ data: subs }, { data: reps }, { data: flagged }] = await Promise.all([
      sb.from("submission_requests").select("*").order("created_at", { ascending: false }).limit(100),
      sb.from("reports").select("*").order("created_at", { ascending: false }).limit(100),
      sb
        .from("ratings")
        .select("*, profiles(title)")
        .in("status", ["flagged", "hidden"])
        .order("updated_at", { ascending: false })
        .limit(100),
    ]);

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
      stats: {
        openReports: reports.filter((r) => r.status === "open").length,
        pendingSubmissions: submissions.filter((s) => s.status === "pending").length,
        hiddenRatings: flaggedRatings.filter((r) => r.status === "hidden").length,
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
    stats: {
      openReports: store.reports.filter((r) => r.status === "open").length,
      pendingSubmissions: store.submissions.filter((s) => s.status === "pending").length,
      hiddenRatings: store.ratings.filter((r) => r.status === "hidden").length,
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
      invalidateSupabaseCache();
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
