import {
  BAYESIAN_MIN_VOTES_M,
  CRITERIA_BY_ROLE,
  MIN_VOTES_FOR_RANKING,
  TAGS_BY_ROLE,
} from "./constants";
import type {
  CitizenRating,
  ConfidenceLevel,
  CriterionAverage,
  ProfileRecord,
  ProfileStats,
  ScoreBucket,
  TagCount,
} from "./types";

function roundOne(val: number): number {
  return Math.round(val * 10) / 10;
}

export function getConfidenceLevel(count: number): ConfidenceLevel {
  if (count >= 25) return "High";
  if (count >= 10) return "Moderate";
  return "Low";
}

/**
 * Bayesian weighted score: (v / (v + m)) * R + (m / (v + m)) * C
 * Dampens extreme small-N ratings (e.g., 1 vote of 5.0 or 0.0).
 */
export function computeBayesianScore(
  rawAverage: number,
  voteCount: number,
  globalMean: number,
  m: number = BAYESIAN_MIN_VOTES_M
): number {
  return roundOne((voteCount / (voteCount + m)) * rawAverage + (m / (voteCount + m)) * globalMean);
}

export function getScoreTone(score: number | null): {
  text: string;
  bg: string;
  border: string;
  ring: string;
  label: string;
} {
  if (score === null) {
    return {
      text: "text-slate-500 dark:text-slate-400",
      bg: "bg-slate-100 dark:bg-slate-800/80",
      border: "border-slate-200 dark:border-slate-700",
      ring: "#94a3b8",
      label: "Unrated",
    };
  }
  if (score >= 4.0) {
    return {
      text: "text-emerald-700 dark:text-emerald-300",
      bg: "bg-emerald-50 dark:bg-emerald-500/15",
      border: "border-emerald-200 dark:border-emerald-500/30",
      ring: "#10b981",
      label: "Strong",
    };
  }
  if (score >= 3.0) {
    return {
      text: "text-teal-700 dark:text-teal-300",
      bg: "bg-teal-50 dark:bg-teal-500/15",
      border: "border-teal-200 dark:border-teal-500/30",
      ring: "#14b8a6",
      label: "Good",
    };
  }
  if (score >= 2.0) {
    return {
      text: "text-amber-700 dark:text-amber-300",
      bg: "bg-amber-50 dark:bg-amber-500/15",
      border: "border-amber-200 dark:border-amber-500/30",
      ring: "#f59e0b",
      label: "Mixed",
    };
  }
  return {
    text: "text-rose-700 dark:text-rose-300",
    bg: "bg-rose-50 dark:bg-rose-500/15",
    border: "border-rose-200 dark:border-rose-500/30",
    ring: "#f43f5e",
    label: "Poor",
  };
}

export function computeGlobalMean(allPublishedRatings: CitizenRating[]): number {
  if (allPublishedRatings.length === 0) return 2.5;
  const sum = allPublishedRatings.reduce((acc, r) => acc + r.overallScore, 0);
  return sum / allPublishedRatings.length;
}

export function computeProfileStats(
  profile: ProfileRecord,
  publishedRatings: CitizenRating[],
  globalMean: number
): ProfileStats {
  const count = publishedRatings.length;

  // Build 0★–5★ histogram (0 is its own explicit bucket!)
  const bucketCounts = [0, 0, 0, 0, 0, 0];
  for (const r of publishedRatings) {
    const bucket = Math.min(5, Math.max(0, Math.round(r.overallScore)));
    bucketCounts[bucket] += 1;
  }
  const histogram: ScoreBucket[] = [5, 4, 3, 2, 1, 0].map((score) => ({
    score,
    count: bucketCounts[score],
    percent: count > 0 ? Math.round((bucketCounts[score] / count) * 100) : 0,
  }));

  // Tag counts (only valid tags for role)
  const sentimentMap = new Map<string, "positive" | "critical">();
  for (const def of TAGS_BY_ROLE[profile.roleCategory] ?? []) {
    sentimentMap.set(def.label, def.sentiment);
  }
  const tagFreq = new Map<string, number>();
  for (const r of publishedRatings) {
    for (const t of r.tags) {
      tagFreq.set(t, (tagFreq.get(t) ?? 0) + 1);
    }
  }
  const topTags: TagCount[] = Array.from(tagFreq.entries())
    .map(([label, tagCount]) => ({
      label,
      sentiment: sentimentMap.get(label) ?? "positive",
      count: tagCount,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  // Sub-criteria averages — ONLY includes submissions where user actually set that criterion!
  const criteriaDefs = CRITERIA_BY_ROLE[profile.roleCategory] ?? [];
  const criteriaAverages: CriterionAverage[] = criteriaDefs.map((def) => {
    let sum = 0;
    let cCount = 0;
    for (const r of publishedRatings) {
      const val = r.criteriaScores[def.key];
      if (typeof val === "number" && Number.isFinite(val)) {
        sum += val;
        cCount += 1;
      }
    }
    return {
      key: def.key,
      label: def.label,
      shortDesc: def.shortDesc,
      average: cCount > 0 ? roundOne(sum / cCount) : null,
      count: cCount,
    };
  });

  if (count === 0) {
    return {
      ratingCount: 0,
      rawAverage: null,
      bayesianScore: null,
      trendDelta: null,
      trendingScore: 0,
      confidence: "Low",
      meetsRankingThreshold: false,
      histogram,
      topTags,
      criteriaAverages,
    };
  }

  const rawAverage = roundOne(
    publishedRatings.reduce((acc, r) => acc + r.overallScore, 0) / count
  );
  const bayesianScore = computeBayesianScore(rawAverage, count, globalMean);

  // Recent trend delta (last 30 days vs older ratings)
  const now = Date.now();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
  const recent = publishedRatings.filter(
    (r) => now - new Date(r.updatedAt).getTime() <= thirtyDaysMs
  );
  const older = publishedRatings.filter(
    (r) => now - new Date(r.updatedAt).getTime() > thirtyDaysMs
  );
  let trendDelta: number | null = null;
  if (recent.length >= 2 && older.length >= 2) {
    const rAvg = recent.reduce((a, r) => a + r.overallScore, 0) / recent.length;
    const oAvg = older.reduce((a, r) => a + r.overallScore, 0) / older.length;
    trendDelta = roundOne(rAvg - oAvg);
  }

  const trendingScore = recent.length * 3 + count;

  return {
    ratingCount: count,
    rawAverage,
    bayesianScore,
    trendDelta,
    trendingScore,
    confidence: getConfidenceLevel(count),
    meetsRankingThreshold: count >= MIN_VOTES_FOR_RANKING,
    histogram,
    topTags,
    criteriaAverages,
  };
}
