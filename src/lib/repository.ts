import fs from "fs";
import path from "path";
import crypto from "crypto";
import { AUTO_HIDE_FLAG_THRESHOLD, MIN_VOTES_FOR_RANKING } from "./constants";
import { computeGlobalMean, computeProfileStats } from "./scoring";
import { SEED_PROFILES, SEED_RATINGS, SEED_SUBMISSIONS } from "./seed-data";
import type {
  CitizenRating,
  DirectoryStats,
  EntityType,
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
} from "./types";

interface StoreData {
  profiles: ProfileRecord[];
  ratings: CitizenRating[];
  helpfulVotes: Record<string, string[]>; // ratingId -> voterHash[]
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

function loadStore(): StoreData {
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
    // Fall back to fresh seed store if disk is unreadable (e.g., serverless read-only fs)
  }
  memoryStore = buildInitialStore();
  return memoryStore;
}

function saveStore(store: StoreData): void {
  memoryStore = store;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    // On read-only serverless runtimes without Supabase configured yet, keep in memory.
  }
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

function getPublishedRatings(store: StoreData): CitizenRating[] {
  return store.ratings.filter((r) => r.status === "published");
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

export function getDirectoryStats(): DirectoryStats {
  const store = loadStore();
  const states = new Set(store.profiles.map((p) => p.state));
  const districts = new Set(store.profiles.map((p) => `${p.state}:${p.district}`));
  const published = getPublishedRatings(store);
  return {
    totalProfiles: store.profiles.length,
    mpCount: store.profiles.filter((p) => p.roleCategory === "MP").length,
    mlaCount: store.profiles.filter((p) => p.roleCategory === "MLA").length,
    officeCount: store.profiles.filter((p) => p.entityType === "office").length,
    stateCount: states.size,
    districtCount: districts.size,
    totalRatings: published.length,
    minVotesForRanking: MIN_VOTES_FOR_RANKING,
  };
}

export function getFilterFacets() {
  const store = loadStore();
  const states = Array.from(new Set(store.profiles.map((p) => p.state))).sort();
  const districtsByState: Record<string, string[]> = {};
  for (const p of store.profiles) {
    if (!districtsByState[p.state]) districtsByState[p.state] = [];
    if (!districtsByState[p.state].includes(p.district)) {
      districtsByState[p.state].push(p.district);
    }
  }
  for (const st of Object.keys(districtsByState)) {
    districtsByState[st].sort();
  }
  const allDistricts = Array.from(new Set(store.profiles.map((p) => p.district))).sort();
  return { states, allDistricts, districtsByState };
}

export function listProfiles(filter: ListProfilesFilter = {}) {
  const store = loadStore();
  const allPublished = getPublishedRatings(store).filter((r) =>
    filter.verifiedOnly ? r.isVerifiedCitizen : true
  );
  const globalMean = computeGlobalMean(allPublished);

  const q = (filter.q ?? "").trim().toLowerCase();
  const entityType = filter.entityType ?? "all";
  const role = filter.role ?? "all";
  const sort = filter.sort ?? "trending";
  const page = Math.max(1, filter.page ?? 1);
  const limit = Math.min(48, Math.max(1, filter.limit ?? 12));

  let items = store.profiles.map((p) => toProfileSummary(p, allPublished, globalMean));

  if (entityType !== "all") {
    items = items.filter((p) => p.entityType === entityType);
  }
  if (filter.state && filter.state !== "all") {
    items = items.filter((p) => p.state === filter.state);
  }
  if (filter.district && filter.district !== "all") {
    items = items.filter((p) => p.district === filter.district);
  }
  if (role !== "all") {
    items = items.filter((p) => p.roleCategory === role);
  }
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

  // Ranking math: enforce minimum vote threshold on Top/Lowest Rated
  // so a 5.0 (1 vote) NEVER beats 4.3 (20 votes)!
  items.sort((a, b) => {
    switch (sort) {
      case "top_rated": {
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (
          (b.stats.bayesianScore ?? -1) - (a.stats.bayesianScore ?? -1) ||
          b.stats.ratingCount - a.stats.ratingCount
        );
      }
      case "lowest_rated": {
        if (a.stats.meetsRankingThreshold !== b.stats.meetsRankingThreshold) {
          return a.stats.meetsRankingThreshold ? -1 : 1;
        }
        return (
          (a.stats.bayesianScore ?? 99) - (b.stats.bayesianScore ?? 99) ||
          b.stats.ratingCount - a.stats.ratingCount
        );
      }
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
          b.stats.ratingCount - a.stats.ratingCount
        );
    }
  });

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
    directoryStats: getDirectoryStats(),
    facets: getFilterFacets(),
  };
}

export function getSearchIndex() {
  const store = loadStore();
  return {
    v: 1,
    builtAt: new Date().toISOString(),
    count: store.profiles.length,
    entries: store.profiles.map((p) => ({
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

export function getProfileDetail(
  slug: string,
  options: {
    reviewSort?: ReviewSortOption;
    tenureId?: string;
    voterHash?: string;
    page?: number;
    limit?: number;
  } = {}
): ProfileDetail | null {
  const store = loadStore();
  const profile = store.profiles.find((p) => p.slug === slug);
  if (!profile) return null;

  const allPublished = getPublishedRatings(store);
  const globalMean = computeGlobalMean(allPublished);
  const summary = toProfileSummary(profile, allPublished, globalMean);

  const tenureMap = new Map(profile.tenures.map((t) => [t.id, t.termLabel]));
  const profilePublished = allPublished.filter((r) => {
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

  const myReportedIds = new Set(
    options.voterHash
      ? store.reports
          .filter((rep) => rep.reporterHash === options.voterHash)
          .map((rep) => rep.ratingId)
      : []
  );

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
    isHelpfulByMe: Boolean(
      options.voterHash && (store.helpfulVotes[r.id] ?? []).includes(options.voterHash)
    ),
    hasReportedByMe: myReportedIds.has(r.id),
  }));

  const mine = options.voterHash
    ? store.ratings.find(
        (r) =>
          r.profileId === profile.id &&
          r.voterHash === options.voterHash &&
          r.status !== "hidden"
      )
    : undefined;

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

export function getProfilesBySlugs(slugs: string[]): ProfileSummary[] {
  const store = loadStore();
  const allPublished = getPublishedRatings(store);
  const globalMean = computeGlobalMean(allPublished);
  const out: ProfileSummary[] = [];
  for (const s of slugs.slice(0, 3)) {
    const found = store.profiles.find((p) => p.slug === s);
    if (found) out.push(toProfileSummary(found, allPublished, globalMean));
  }
  return out;
}

export function upsertRating(input: {
  slug: string;
  overallScore: number;
  criteriaScores: Record<string, number>;
  tags: string[];
  reviewText?: string;
  serviceContext?: string;
  tenureId?: string;
  voterHash: string;
}): { rating: CitizenRating; updated: boolean; detail: ProfileDetail } | null {
  const store = loadStore();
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

  saveStore(store);
  const detail = getProfileDetail(profile.slug, { voterHash: input.voterHash })!;
  return { rating: saved, updated, detail };
}

export function toggleHelpfulVote(ratingId: string, voterHash: string) {
  const store = loadStore();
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
  saveStore(store);
  return { ratingId, helpfulCount: rating.helpfulCount, isHelpful };
}

export function createReport(input: {
  ratingId: string;
  reason: ReportReason;
  notes?: string;
  reporterHash: string;
}) {
  const store = loadStore();
  const rating = store.ratings.find((r) => r.id === input.ratingId);
  if (!rating) return { error: "Rating not found" as const };

  const duplicate = store.reports.some(
    (rep) => rep.ratingId === input.ratingId && rep.reporterHash === input.reporterHash
  );
  if (duplicate) {
    return { error: "You have already reported this review" as const };
  }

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

  // Auto-hide after AUTO_HIDE_FLAG_THRESHOLD independent reports!
  rating.flagCount += 1;
  let autoHidden = false;
  if (rating.flagCount >= AUTO_HIDE_FLAG_THRESHOLD && rating.status === "published") {
    rating.status = "hidden";
    autoHidden = true;
  } else if (rating.status === "published") {
    rating.status = "flagged";
  }

  saveStore(store);
  return { report, autoHidden };
}

export function createSubmission(input: {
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
  const store = loadStore();
  const submission: SubmissionRecord = {
    id: `sub-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  store.submissions.unshift(submission);
  saveStore(store);
  return submission;
}

export function getModerationQueue() {
  const store = loadStore();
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

export function moderateAction(input: {
  kind: "rating" | "submission" | "report";
  id: string;
  action: "publish" | "hide" | "approve" | "reject" | "dismiss";
}) {
  const store = loadStore();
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
  saveStore(store);
  return true;
}
