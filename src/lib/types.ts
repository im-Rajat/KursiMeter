export type EntityType = "elected" | "office";

export type RoleCategory =
  | "MP"
  | "MLA"
  | "MLC"
  | "CORPORATOR"
  | "DM"
  | "GST"
  | "POLICE"
  | "MUNICIPAL"
  | "OTHER";

export type RatingStatus = "published" | "flagged" | "hidden";

export type SortOption = "trending" | "top_rated" | "lowest_rated" | "most_reviewed" | "record";

export type ReviewSortOption = "recent" | "highest" | "lowest" | "helpful";

export type ConfidenceLevel = "Low" | "Moderate" | "High";

export type SubmissionType = "new_profile" | "transfer_update" | "correction";

export type ReportReason =
  | "abuse"
  | "defamation"
  | "spam"
  | "doxxing"
  | "wrong_office";

export interface CriterionDef {
  key: string;
  label: string;
  shortDesc: string;
}

export interface TagDef {
  label: string;
  sentiment: "positive" | "critical";
}

export interface SourceField {
  label: string;
  value: string;
  sourceName: string;
  sourceUrl?: string;
  asOf: string;
  exempt?: boolean;
  notPublished?: boolean;
}

export interface OfficialRecord {
  /** 0-100 cohort percentile (null if unverified or insufficient metrics) */
  percentile: number | null;
  cohortLabel: string;
  metricsUsedCount: number;
  summaryNote: string;
  fields: SourceField[];
  /** Informational only — explicitly NEVER scored */
  declaredCasesCount?: number;
  declaredCasesNote?: string;
}

export interface OfficialReply {
  authorTitle: string;
  verifiedChannel: string; // e.g., ".gov.in" / ".nic.in"
  message: string;
  postedAt: string;
}

export interface TenureRecord {
  id: string;
  holderName: string;
  termLabel: string;
  startDate: string | null;
  endDate: string | null;
  isCurrent: boolean;
  sourceUrl?: string;
}

export interface ProfileRecord {
  id: string;
  slug: string;
  entityType: EntityType;
  roleCategory: RoleCategory;
  title: string;
  subtitle: string;
  partyOrDept: string;
  state: string;
  stateCode: string;
  district: string;
  constituency?: string;
  pinCodes: string[];
  address?: string;
  officialEmail?: string;
  officialPortalUrl?: string;
  roleExplainer: string;
  /** Separates Ministers from Backbenchers so 1-metric ministers don't skew rankings */
  cohortGroup?: "minister" | "legislator" | "local" | "office";
  isDemo: boolean;
  officialRecord: OfficialRecord;
  officialReply?: OfficialReply | null;
  tenures: TenureRecord[];
  escalationChain?: string[];
}

export interface CitizenRating {
  id: string;
  profileId: string;
  tenureId?: string;
  overallScore: number; // 0.0 to 5.0 in 0.5 steps
  /** ONLY criteria the user actually touched — no default-3.0 bias! */
  criteriaScores: Record<string, number>;
  tags: string[]; // max 3
  reviewText?: string;
  serviceContext?: string;
  voterHash: string;
  isVerifiedCitizen: boolean;
  helpfulCount: number;
  flagCount: number;
  status: RatingStatus;
  createdAt: string;
  updatedAt: string;
  isUpdated?: boolean;
}

export interface PublicRatingView {
  id: string;
  tenureId?: string;
  tenureLabel: string;
  overallScore: number;
  criteriaScores: Record<string, number>;
  tags: string[];
  reviewText?: string;
  serviceContext?: string;
  isVerifiedCitizen: boolean;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
  isUpdated: boolean;
  isMine?: boolean;
  isHelpfulByMe?: boolean;
  hasReportedByMe?: boolean;
}

export interface ScoreBucket {
  score: number; // 0..5
  count: number;
  percent: number;
}

export interface TagCount {
  label: string;
  sentiment: "positive" | "critical";
  count: number;
}

export interface CriterionAverage {
  key: string;
  label: string;
  shortDesc: string;
  average: number | null;
  count: number;
}

export interface ProfileStats {
  ratingCount: number;
  rawAverage: number | null;
  bayesianScore: number | null;
  trendDelta: number | null;
  trendingScore: number;
  confidence: ConfidenceLevel;
  meetsRankingThreshold: boolean;
  histogram: ScoreBucket[];
  topTags: TagCount[];
  criteriaAverages: CriterionAverage[];
}

export interface ProfileSummary extends ProfileRecord {
  stats: ProfileStats;
  currentTenure: TenureRecord | null;
}

export interface ProfileDetail extends ProfileSummary {
  reviews: PublicRatingView[];
  totalPublishedReviews: number;
  myExistingRating?: {
    overallScore: number;
    criteriaScores: Record<string, number>;
    tags: string[];
    reviewText?: string;
    serviceContext?: string;
    tenureId?: string;
  } | null;
}

export interface ReportRecord {
  id: string;
  ratingId: string;
  profileSlug: string;
  reviewSnippet: string;
  reason: ReportReason;
  notes?: string;
  reporterHash: string;
  status: "open" | "reviewed" | "dismissed";
  createdAt: string;
}

export interface SubmissionRecord {
  id: string;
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
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface DirectoryStats {
  totalProfiles: number;
  mpCount: number;
  mlaCount: number;
  officeCount: number;
  stateCount: number;
  districtCount: number;
  totalRatings: number;
  minVotesForRanking: number;
}

export interface WhoIssue {
  id: string;
  label: string;
  icon: string;
  primaryRole: RoleCategory;
  primaryOffice: string;
  secondaryLever: string;
  escalationChain: string[];
  whatYouCanDo: string;
  portalHint?: string;
}
