"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Award,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flame,
  Landmark,
  Layers,
  MessageSquareText,
  ReceiptIndianRupee,
  Search,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  TrendingDown,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { QUICK_TRY_PINS, ROLE_META } from "@/lib/constants";
import type {
  DirectoryStats,
  EntityType,
  ProfileSummary,
  RoleCategory,
  SortOption,
} from "@/lib/types";
import type { NewsSpotlight } from "@/lib/trending-news";
import { AvatarBadge } from "./AvatarBadge";
import { MeterGauge } from "./MeterGauge";
import { ProfileCard } from "./ProfileCard";

interface DirectoryClientProps {
  initialItems: ProfileSummary[];
  initialTotal: number;
  initialPage: number;
  initialTotalPages: number;
  initialStats: DirectoryStats;
  initialFacets: {
    states: string[];
    allDistricts: string[];
    districtsByState: Record<string, string[]>;
    constituenciesByState: Record<string, string[]>;
  };
  newsSpotlights?: NewsSpotlight[];
}

const ROLE_TILES: Array<{
  role: RoleCategory | "all";
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { role: "all", label: "All Chairs", hint: "Browse everything", icon: Layers },
  { role: "MP", label: "MP", hint: "Laws & MPLADS", icon: Landmark },
  { role: "MLA", label: "MLA", hint: "Local state works", icon: Users },
  { role: "CORPORATOR", label: "Corporator", hint: "Ward streets", icon: Building2 },
  { role: "DM", label: "DM / Collector", hint: "Land & Jan Sunwai", icon: Shield },
  { role: "GST", label: "GST Office", hint: "Tax & refunds", icon: ReceiptIndianRupee },
  { role: "POLICE", label: "Police", hint: "Safety & FIR", icon: ShieldAlert },
  { role: "MUNICIPAL", label: "Municipal", hint: "Roads & garbage", icon: Building2 },
];

export function DirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialStats,
  initialFacets,
  newsSpotlights = [],
}: DirectoryClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [stats, setStats] = useState(initialStats);
  const [facets, setFacets] = useState(initialFacets);
  const [loading, setLoading] = useState(false);
  const [resolvedPin, setResolvedPin] = useState<{
    pin: string;
    district: string;
    state: string;
    area?: string;
  } | null>(null);

  const [searchInput, setSearchInput] = useState(searchParams.get("q") || "");
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [entityType, setEntityType] = useState<EntityType | "all">(
    (searchParams.get("entityType") as EntityType) || "all"
  );
  const [stateFilter, setStateFilter] = useState(searchParams.get("state") || "all");
  const [districtFilter, setDistrictFilter] = useState(searchParams.get("district") || "all");
  const [roleFilter, setRoleFilter] = useState<RoleCategory | "all">(
    (searchParams.get("role") as RoleCategory) || "all"
  );
  const [sort, setSort] = useState<SortOption>(
    (searchParams.get("sort") as SortOption) || "trending"
  );

  // Featured interactive hero meter preview:
  // Prioritizes chairs IN THE NEWS today (via live Google News RSS, cached 6h!)
  const featuredPool = useMemo(() => {
    if (newsSpotlights.length > 0) {
      return newsSpotlights.map((n) => ({
        slug: n.slug,
        title: n.title,
        roleCategory: (n.roleCategory as RoleCategory) || "MP",
        entityType: (n.roleCategory === "DM" || n.roleCategory === "GST" || n.roleCategory === "POLICE" || n.roleCategory === "MUNICIPAL" ? "office" : "elected") as EntityType,
        district: n.district,
        state: n.state,
        headline: n.headline,
        newsUrl: n.newsUrl,
        bayesianScore: n.bayesianScore,
        ratingCount: n.ratingCount,
        tags: [] as Array<{ label: string; sentiment: "positive" | "critical"; count: number }>,
      }));
    }
    return initialItems.slice(0, 5).map((p) => ({
      slug: p.slug,
      title: p.title,
      roleCategory: p.roleCategory,
      entityType: p.entityType,
      district: p.district,
      state: p.state,
      headline: "",
      newsUrl: "",
      bayesianScore: p.stats.bayesianScore,
      ratingCount: p.stats.ratingCount,
      tags: p.stats.topTags.slice(0, 2),
    }));
  }, [initialItems, newsSpotlights]);
  const [featuredIdx, setFeaturedIdx] = useState(0);
  const featured = featuredPool[featuredIdx] ?? featuredPool[0];

  // Pulse highlights — never show misleading "0 votes" as "Most Active Chair"!
  const pulse = useMemo(() => {
    const ranked = initialItems.filter((p) => p.stats.meetsRankingThreshold);
    const highest = [...ranked].sort(
      (a, b) => (b.stats.bayesianScore ?? 0) - (a.stats.bayesianScore ?? 0)
    )[0];
    const lowest = [...ranked].sort(
      (a, b) => (a.stats.bayesianScore ?? 99) - (b.stats.bayesianScore ?? 99)
    )[0];
    const mostActive = [...initialItems]
      .filter((p) => p.stats.ratingCount > 0)
      .sort((a, b) => b.stats.ratingCount - a.stats.ratingCount)[0];
    const topRecord = [...initialItems]
      .filter((p) => p.officialRecord.percentile !== null)
      .sort((a, b) => (b.officialRecord.percentile ?? 0) - (a.officialRecord.percentile ?? 0))[0];
    return { highest, lowest, mostActive, topRecord };
  }, [initialItems]);

  const availableDistricts =
    stateFilter !== "all"
      ? facets.districtsByState[stateFilter] ?? []
      : facets.allDistricts;
  const availableConstituencies =
    stateFilter !== "all"
      ? (facets.constituenciesByState?.[stateFilter] ?? []).filter(
          (c) => !availableDistricts.includes(c)
        )
      : [];

  const ELECTED_ROLES: RoleCategory[] = ["MP", "MLA", "MLC", "CORPORATOR"];
  const OFFICE_ROLES: RoleCategory[] = ["DM", "GST", "POLICE", "MUNICIPAL"];
  const roleOptions: RoleCategory[] =
    entityType === "elected"
      ? ELECTED_ROLES
      : entityType === "office"
        ? OFFICE_ROLES
        : [...ELECTED_ROLES, ...OFFICE_ROLES];

  const SORT_TABS: Array<{
    value: SortOption;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { value: "trending", label: "Trending", icon: Flame },
    { value: "top_rated", label: "Top Rated", icon: Trophy },
    { value: "lowest_rated", label: "Lowest Rated", icon: TrendingDown },
    { value: "most_reviewed", label: "Most Votes", icon: MessageSquareText },
    { value: "record", label: "Official Record", icon: Award },
  ];

  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (entityType !== "all") {
    activeChips.push({
      key: "entityType",
      label: entityType === "elected" ? "Elected (MP / MLA)" : "Public Offices",
      onRemove: () => applyFilter({ entityType: "all", page: 1 }),
    });
  }
  if (stateFilter !== "all") {
    activeChips.push({
      key: "state",
      label: stateFilter,
      onRemove: () => applyFilter({ state: "all", district: "all", page: 1 }),
    });
  }
  if (districtFilter !== "all") {
    activeChips.push({
      key: "district",
      label: districtFilter,
      onRemove: () => applyFilter({ district: "all", page: 1 }),
    });
  }
  if (roleFilter !== "all") {
    activeChips.push({
      key: "role",
      label: ROLE_META[roleFilter]?.label ?? roleFilter,
      onRemove: () => applyFilter({ role: "all", page: 1 }),
    });
  }
  if (query.trim()) {
    activeChips.push({
      key: "query",
      label: `“${query.trim()}”`,
      onRemove: () => {
        setSearchInput("");
        applyFilter({ q: "", page: 1 });
      },
    });
  }

  async function fetchDirectory(next: {
    q: string;
    entityType: EntityType | "all";
    state: string;
    district: string;
    role: RoleCategory | "all";
    sort: SortOption;
    page: number;
  }) {
    setLoading(true);
    const params = new URLSearchParams();
    if (next.q.trim()) params.set("q", next.q.trim());
    if (next.entityType !== "all") params.set("entityType", next.entityType);
    if (next.state !== "all") params.set("state", next.state);
    if (next.district !== "all") params.set("district", next.district);
    if (next.role !== "all") params.set("role", next.role);
    if (next.sort !== "trending") params.set("sort", next.sort);
    if (next.page > 1) params.set("page", String(next.page));

    const urlQuery = params.toString();
    router.replace(urlQuery ? `/?${urlQuery}` : "/", { scroll: false });

    params.set("limit", "12");
    params.set("includeMeta", "0");
    try {
      const res = await fetch(`/api/profiles?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.totalPages);
      if (data.directoryStats) setStats(data.directoryStats);
      if (data.facets) setFacets(data.facets);
      setResolvedPin(data.resolvedPin ?? null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const paramQ = searchParams.get("q") || "";
    const paramRole = (searchParams.get("role") as RoleCategory) || "all";
    if (paramQ !== query || paramRole !== roleFilter) {
      setSearchInput(paramQ);
      setQuery(paramQ);
      setRoleFilter(paramRole);
      fetchDirectory({
        q: paramQ,
        entityType,
        state: stateFilter,
        district: districtFilter,
        role: paramRole,
        sort,
        page: 1,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function applyFilter(
    overrides: Partial<{
      q: string;
      entityType: EntityType | "all";
      state: string;
      district: string;
      role: RoleCategory | "all";
      sort: SortOption;
      page: number;
    }>
  ) {
    const next = {
      q: overrides.q ?? query,
      entityType: overrides.entityType ?? entityType,
      state: overrides.state ?? stateFilter,
      district: overrides.district ?? districtFilter,
      role: overrides.role ?? roleFilter,
      sort: overrides.sort ?? sort,
      page: overrides.page ?? 1,
    };
    setQuery(next.q);
    setEntityType(next.entityType);
    setStateFilter(next.state);
    setDistrictFilter(next.district);
    setRoleFilter(next.role);
    setSort(next.sort);
    setPage(next.page);
    fetchDirectory(next);
  }

  function clearAll() {
    setSearchInput("");
    applyFilter({
      q: "",
      entityType: "all",
      state: "all",
      district: "all",
      role: "all",
      sort: "trending",
      page: 1,
    });
  }

  const hasActiveFilters =
    Boolean(query) ||
    entityType !== "all" ||
    stateFilter !== "all" ||
    districtFilter !== "all" ||
    roleFilter !== "all";

  return (
    <div className="editorial-bg">
      {/* SPLIT EDITORIAL HERO (Completely Distinct From JanRate & RankYourPolitician!) */}
      <section className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left Column: Story + Instant Search + Actions */}
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-300/70 bg-orange-100/70 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#c2410c] dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
              Citizen Scorecard · 0.0 to 5.0 Meter
            </div>

            <h1 className="mt-4 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#171614] sm:text-6xl dark:text-[#f5f3ee]">
              Every chair has a{" "}
              <span className="text-[#d9480f] italic">report card.</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
              Score your local <strong>MP, MLA, DM, GST Office, Police &amp; Municipal</strong>{" "}
              desk from real service experience — kept strictly separate from verified public
              records.
            </p>

            {/* Instant Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                applyFilter({ q: searchInput, page: 1 });
                document.getElementById("directory-list")?.scrollIntoView({ behavior: "smooth" });
              }}
              className="mt-6 flex max-w-xl items-center gap-2 rounded-2xl border-2 border-[#171614] bg-white p-1.5 shadow-[4px_4px_0_#171614] dark:border-stone-500 dark:bg-[#1a1b18] dark:shadow-[4px_4px_0_#d9480f]"
            >
              <Search className="ml-2.5 h-5 w-5 shrink-0 text-stone-400" />
              <input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Enter 6-digit PIN, city, office, or name..."
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-[#171614] placeholder:text-stone-400 outline-none dark:text-white"
              />
              {searchInput && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setSearchInput("");
                    applyFilter({ q: "", page: 1 });
                  }}
                  className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="shrink-0 rounded-xl bg-[#d9480f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#c2410c] disabled:opacity-70"
              >
                {loading ? "Searching..." : "Find Chair"}
              </button>
            </form>

            {/* Subtle editorial quick-jump links (distinct from pill strips) */}
            <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
              <span className="font-semibold text-stone-400">Jump to:</span>
              {QUICK_TRY_PINS.slice(0, 4).map((p) => (
                <button
                  key={p.pin}
                  type="button"
                  onClick={() => {
                    setSearchInput(p.city);
                    applyFilter({ q: p.city, page: 1 });
                    document
                      .getElementById("directory-list")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="font-semibold text-stone-600 underline decoration-[#d6cec0] underline-offset-4 transition hover:text-[#d9480f] hover:decoration-[#d9480f] dark:text-stone-300 dark:decoration-stone-700"
                >
                  {p.city}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setSearchInput("GST");
                  applyFilter({ q: "", role: "GST", page: 1 });
                  document
                    .getElementById("directory-list")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="font-semibold text-[#0f766e] underline decoration-teal-300 underline-offset-4 transition hover:decoration-[#0f766e] dark:text-teal-400"
              >
                GST Offices
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchInput("DM");
                  applyFilter({ q: "", role: "DM", page: 1 });
                  document
                    .getElementById("directory-list")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="font-semibold text-[#0f766e] underline decoration-teal-300 underline-offset-4 transition hover:decoration-[#0f766e] dark:text-teal-400"
              >
                DM Offices
              </button>
            </div>

            {/* Compact Single-Line Ticker Stats + Triage Shortcut */}
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e4ddd1] pt-4 text-xs font-semibold text-stone-600 dark:border-stone-800 dark:text-stone-400">
              <span>
                <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                  {stats.totalProfiles.toLocaleString("en-IN")}
                </strong>{" "}
                Chairs
              </span>
              <span>
                <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                  {stats.totalRatings.toLocaleString("en-IN")}
                </strong>{" "}
                Citizen Votes
              </span>
              <span>
                <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                  {stats.stateCount}
                </strong>{" "}
                States · {stats.districtCount} Districts
              </span>
              <Link
                href="/who"
                className="inline-flex items-center gap-1 font-bold text-[#0f766e] hover:underline dark:text-teal-400"
              >
                <Compass className="h-3.5 w-3.5" />
                Not sure who to rate?
              </Link>
            </div>
          </div>

          {/* Right Column: Live Interactive KursiMeter Spotlight Card */}
          {featured && (
            <div className="rounded-3xl border-2 border-[#171614] bg-white p-6 shadow-[8px_8px_0_#171614] dark:border-stone-700 dark:bg-[#1a1b18] dark:shadow-[8px_8px_0_#d9480f]">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#d9480f]">
                  <span className="h-2 w-2 rounded-full bg-[#d9480f]" />
                  {featured.headline ? "In the News" : "Spotlight Chair"} · {featuredIdx + 1}/
                  {featuredPool.length}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label="Previous featured chair"
                    onClick={() =>
                      setFeaturedIdx(
                        (i) => (i - 1 + featuredPool.length) % featuredPool.length
                      )
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next featured chair"
                    onClick={() => setFeaturedIdx((i) => (i + 1) % featuredPool.length)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 flex flex-col items-center text-center">
                <AvatarBadge
                  title={featured.title}
                  entityType={featured.entityType}
                  roleCategory={featured.roleCategory}
                  size="lg"
                />
                <span className="mt-2.5 rounded-full bg-orange-50 px-3 py-0.5 text-[11px] font-bold text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
                  {ROLE_META[featured.roleCategory].label}
                </span>
                <h2 className="mt-2 font-display text-xl font-bold leading-snug text-[#171614] dark:text-white">
                  {featured.title}
                </h2>
                <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                  {featured.district}, {featured.state}
                </p>

                <div className="my-4">
                  <MeterGauge score={featured.bayesianScore} size="lg" />
                </div>

                {featured.headline && (
                  <a
                    href={featured.newsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mb-3 line-clamp-2 rounded-xl border border-[#ece6db] bg-[#faf8f4] px-3 py-2 text-[11px] font-medium leading-snug text-stone-700 hover:border-[#d9480f]/50 hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-300"
                  >
                    &ldquo;{featured.headline}&rdquo;
                  </a>
                )}

                {featured.tags.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {featured.tags.map((t) => (
                      <span
                        key={t.label}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          t.sentiment === "positive"
                            ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : "bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300"
                        }`}
                      >
                        {t.label} ({t.count})
                      </span>
                    ))}
                  </div>
                )}

                <Link
                  href={`/profile/${featured.slug}`}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#171614] py-2.5 text-xs font-extrabold text-white transition hover:bg-[#d9480f] dark:bg-[#d9480f] dark:hover:bg-[#c2410c]"
                >
                  {featured.ratingCount > 0
                    ? `Open Scorecard & Rate (${featured.ratingCount} ${
                        featured.ratingCount === 1 ? "vote" : "votes"
                      })`
                    : "Be First to Rate This Chair"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* 3-Card CIVIC PULSE Spotlight Band (honest even before votes grow!) */}
        <section className="grid gap-3 md:grid-cols-3">
          {pulse.highest ? (
            <Link
              href={`/profile/${pulse.highest.slug}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  <Trophy className="h-3.5 w-3.5" /> Highest Rated Chair
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#d9480f] dark:text-white">
                  {pulse.highest.title}
                </div>
                <div className="text-[11px] text-stone-400">
                  {ROLE_META[pulse.highest.roleCategory].shortLabel} · {pulse.highest.district} ·{" "}
                  {pulse.highest.stats.ratingCount} votes
                </div>
              </div>
              <div className="shrink-0 rounded-xl bg-[#f6f2ea] px-2.5 py-1.5 text-lg font-extrabold tabular-nums text-[#171614] dark:bg-[#111210] dark:text-white">
                {pulse.highest.stats.bayesianScore?.toFixed(1) ?? "—"}
              </div>
            </Link>
          ) : (
            pulse.topRecord && (
              <Link
                href={`/profile/${pulse.topRecord.slug}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#0f766e]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
              >
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0f766e] dark:text-teal-400">
                    <Trophy className="h-3.5 w-3.5" /> Top Official Record
                  </div>
                  <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#0f766e] dark:text-white">
                    {pulse.topRecord.title}
                  </div>
                  <div className="text-[11px] text-stone-400">
                    Digital Sansad · {pulse.topRecord.district}, {pulse.topRecord.state}
                  </div>
                </div>
                <div className="shrink-0 rounded-xl bg-teal-50 px-2.5 py-1.5 text-xs font-extrabold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                  Top {Math.max(1, 100 - (pulse.topRecord.officialRecord.percentile ?? 0))}%
                </div>
              </Link>
            )
          )}

          {pulse.mostActive ? (
            <Link
              href={`/profile/${pulse.mostActive.slug}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#d9480f] dark:text-orange-400">
                  <Flame className="h-3.5 w-3.5" /> Most Active Chair
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#d9480f] dark:text-white">
                  {pulse.mostActive.title}
                </div>
                <div className="text-[11px] text-stone-400">
                  {ROLE_META[pulse.mostActive.roleCategory].shortLabel} ·{" "}
                  {pulse.mostActive.district} · {pulse.mostActive.stats.ratingCount} votes
                </div>
              </div>
              <div className="shrink-0 rounded-xl bg-[#f6f2ea] px-2.5 py-1.5 text-lg font-extrabold tabular-nums text-[#171614] dark:bg-[#111210] dark:text-white">
                {pulse.mostActive.stats.bayesianScore?.toFixed(1) ?? "—"}
              </div>
            </Link>
          ) : (
            <Link
              href="/?role=GST"
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#d9480f] dark:text-orange-400">
                  <Flame className="h-3.5 w-3.5" /> Rate Local Babus Too
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#d9480f] dark:text-white">
                  GST, DM, Police &amp; Municipal Offices
                </div>
                <div className="text-[11px] text-stone-400">
                  {stats.officeCount.toLocaleString("en-IN")} permanent offices across India
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#d9480f]" />
            </Link>
          )}

          {pulse.lowest ? (
            <Link
              href={`/profile/${pulse.lowest.slug}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  <TrendingDown className="h-3.5 w-3.5" /> Needs Most Attention
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#d9480f] dark:text-white">
                  {pulse.lowest.title}
                </div>
                <div className="text-[11px] text-stone-400">
                  {ROLE_META[pulse.lowest.roleCategory].shortLabel} · {pulse.lowest.district} ·{" "}
                  {pulse.lowest.stats.ratingCount} votes
                </div>
              </div>
              <div className="shrink-0 rounded-xl bg-[#f6f2ea] px-2.5 py-1.5 text-lg font-extrabold tabular-nums text-[#171614] dark:bg-[#111210] dark:text-white">
                {pulse.lowest.stats.bayesianScore?.toFixed(1) ?? "—"}
              </div>
            </Link>
          ) : (
            <Link
              href={newsSpotlights[0] ? `/profile/${newsSpotlights[0].slug}` : "/who"}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#e6dfd3] bg-white px-4 py-3.5 transition hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  <TrendingDown className="h-3.5 w-3.5" /> Trending in News
                </div>
                <div className="mt-1 truncate text-sm font-bold text-[#171614] group-hover:text-[#d9480f] dark:text-white">
                  {newsSpotlights[0]?.title ?? "Find Who's Responsible"}
                </div>
                <div className="text-[11px] text-stone-400">
                  {newsSpotlights[0]
                    ? `${newsSpotlights[0].district}, ${newsSpotlights[0].state} · Tap to rate`
                    : "Pick your civic issue & escalation chain"}
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-rose-600" />
            </Link>
          )}
        </section>

        {/* Visual Role Discovery Tiles (Super Easy 1-Click Navigation!) */}
        <section id="directory-list" className="mt-10 scroll-mt-20">
          <div className="mb-3 flex items-end justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#171614] dark:text-white">
                Browse by Chair
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Tap a role to jump straight to local report cards
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-bold text-[#d9480f] hover:underline"
              >
                Reset All Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
            {ROLE_TILES.map((tile) => {
              const active = roleFilter === tile.role;
              const Icon = tile.icon;
              return (
                <button
                  key={tile.role}
                  type="button"
                  onClick={() => {
                    const nextEntity: EntityType | "all" =
                      tile.role === "all"
                        ? "all"
                        : ELECTED_ROLES.includes(tile.role)
                          ? "elected"
                          : "office";
                    applyFilter({
                      role: tile.role,
                      entityType: nextEntity,
                      page: 1,
                    });
                  }}
                  className={`flex flex-col items-start rounded-2xl border p-3 text-left transition ${
                    active
                      ? "border-[#171614] bg-[#171614] text-white shadow-sm dark:border-[#d9480f] dark:bg-[#d9480f]"
                      : "border-[#e6dfd3] bg-white text-[#171614] hover:border-[#d9480f]/60 dark:border-[#2d2e29] dark:bg-[#1a1b18] dark:text-stone-100"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? "text-orange-300 dark:text-white" : "text-[#d9480f]"}`}
                  />
                  <span className="mt-2 text-xs font-extrabold leading-tight">
                    {tile.label}
                  </span>
                  <span
                    className={`mt-0.5 text-[10px] ${
                      active ? "text-stone-300 dark:text-orange-100" : "text-stone-400"
                    }`}
                  >
                    {tile.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Editorial Entity Switcher + Labeled Filter Studio + Sort Tabs */}
        <section className="mt-5 space-y-3">
          {/* 1. Entity Type Switcher (All / Elected / Public Offices) */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#dfd8ca] bg-[#faf8f4] p-1 dark:border-[#2d2e29] dark:bg-[#141512]">
            {(
              [
                { value: "all", label: "All Chairs", icon: Layers },
                { value: "elected", label: "Elected (MP / MLA)", icon: Landmark },
                {
                  value: "office",
                  label: "Public Offices (DM / GST / Police / Municipal)",
                  icon: Building2,
                },
              ] as const
            ).map((opt) => {
              const active = entityType === opt.value;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const roleStillValid =
                      roleFilter === "all" ||
                      opt.value === "all" ||
                      (opt.value === "elected" && ELECTED_ROLES.includes(roleFilter)) ||
                      (opt.value === "office" && OFFICE_ROLES.includes(roleFilter));
                    applyFilter({
                      entityType: opt.value,
                      role: roleStillValid ? roleFilter : "all",
                      page: 1,
                    });
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#171614] text-white shadow-xs dark:bg-[#d9480f]"
                      : "text-stone-600 hover:bg-white hover:text-[#171614] dark:text-stone-300 dark:hover:bg-[#1f201d]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* 2. Labeled Filter Panel + Removable Active Chips */}
          <div className="rounded-2xl border border-[#e6dfd3] bg-white p-4 shadow-[3px_3px_0_rgba(23,22,20,0.06)] dark:border-[#2d2e29] dark:bg-[#1a1b18]">
            <div className="mb-3 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-stone-400">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#d9480f]" />
              Filter Directory
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label
                  htmlFor="filter-state"
                  className="mb-1 block text-[11px] font-bold text-stone-600 dark:text-stone-300"
                >
                  State / UT
                </label>
                <select
                  id="filter-state"
                  value={stateFilter}
                  onChange={(e) =>
                    applyFilter({ state: e.target.value, district: "all", page: 1 })
                  }
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-xs font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
                >
                  <option value="all">All States &amp; UTs</option>
                  {facets.states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-district"
                  className="mb-1 block text-[11px] font-bold text-stone-600 dark:text-stone-300"
                >
                  District / Constituency
                </label>
                <select
                  id="filter-district"
                  value={districtFilter}
                  onChange={(e) => applyFilter({ district: e.target.value, page: 1 })}
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-xs font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
                >
                  <option value="all">
                    {stateFilter !== "all"
                      ? "All Districts & Constituencies"
                      : "All Districts"}
                  </option>
                  <optgroup label="Districts">
                    {availableDistricts.map((d) => (
                      <option key={`d-${d}`} value={d}>
                        {d}
                      </option>
                    ))}
                  </optgroup>
                  {availableConstituencies.length > 0 && (
                    <optgroup label="Constituencies">
                      {availableConstituencies.map((c) => (
                        <option key={`c-${c}`} value={c}>
                          {c}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-role"
                  className="mb-1 block text-[11px] font-bold text-stone-600 dark:text-stone-300"
                >
                  Role Category
                </label>
                <select
                  id="filter-role"
                  value={roleFilter}
                  onChange={(e) => {
                    const nextRole = e.target.value as RoleCategory | "all";
                    const nextEntity: EntityType | "all" =
                      nextRole === "all"
                        ? entityType
                        : ELECTED_ROLES.includes(nextRole)
                          ? "elected"
                          : "office";
                    applyFilter({ role: nextRole, entityType: nextEntity, page: 1 });
                  }}
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-xs font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
                >
                  <option value="all">All Roles</option>
                  {roleOptions.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_META[r].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {activeChips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#efe9de] pt-3 dark:border-stone-800">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onRemove}
                    className="inline-flex items-center gap-1 rounded-full border border-[#dfd8ca] bg-[#f6f2ea] px-2.5 py-1 text-[11px] font-bold text-[#171614] transition hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-200"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3 w-3 opacity-60" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={clearAll}
                  className="ml-1 text-[11px] font-extrabold text-[#d9480f] hover:underline"
                >
                  Clear All
                </button>
              </div>
            )}
          </div>

          {/* 3. One-Click Sort Tabs + Live Result Count */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#dfd8ca] bg-white p-1 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
              {SORT_TABS.map((tab) => {
                const active = sort === tab.value;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => applyFilter({ sort: tab.value, page: 1 })}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? "bg-[#171614] text-white dark:bg-[#d9480f]"
                        : "text-stone-600 hover:bg-[#f6f2ea] hover:text-[#171614] dark:text-stone-300 dark:hover:bg-[#111210]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              {resolvedPin && (
                <span className="mr-2 inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                  PIN {resolvedPin.pin} → {resolvedPin.district}, {resolvedPin.state}
                </span>
              )}
              Showing <strong className="text-[#171614] dark:text-white">{total}</strong>{" "}
              {total === 1 ? "report card" : "report cards"}
            </div>
          </div>
        </section>

        {/* Grouped PIN Dashboard when user searches a 6-digit PIN */}
        {resolvedPin && items.length > 0 && (
          <section className="mt-5 rounded-2xl border-2 border-[#0f766e]/30 bg-teal-50/70 p-4 dark:border-teal-500/30 dark:bg-teal-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#0f766e] dark:text-teal-300">
                  Your Local Chairs · PIN {resolvedPin.pin}
                  {resolvedPin.area ? ` (${resolvedPin.area})` : ""}
                </div>
                <h3 className="font-display text-lg font-bold text-[#171614] dark:text-white">
                  {resolvedPin.district}, {resolvedPin.state}
                </h3>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px] font-bold">
                <span className="rounded-full bg-white px-2.5 py-1 text-[#c2410c] ring-1 ring-orange-200 dark:bg-[#1a1b18] dark:text-orange-300 dark:ring-orange-700">
                  {items.filter((x) => x.entityType === "elected").length} Elected on page
                </span>
                <span className="rounded-full bg-white px-2.5 py-1 text-[#0f766e] ring-1 ring-teal-200 dark:bg-[#1a1b18] dark:text-teal-300 dark:ring-teal-700">
                  {items.filter((x) => x.entityType === "office").length} Public Offices on page
                </span>
              </div>
            </div>
          </section>
        )}

        {/* Spacious 2-Column Horizontal Report Cards Grid */}
        <section
          className={`mt-5 grid gap-4 lg:grid-cols-2 transition-opacity ${
            loading ? "opacity-60" : "opacity-100"
          }`}
        >
          {items.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-[#d6cec0] bg-white px-6 py-14 text-center dark:border-stone-700 dark:bg-[#1a1b18]">
              <p className="font-display text-lg font-bold text-[#171614] dark:text-white">
                No matching chairs found
              </p>
              <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
                Try clearing filters or enter another PIN (201301, 221001, 560001).
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 rounded-xl bg-[#d9480f] px-5 py-2 text-xs font-bold text-white"
              >
                Show All Chairs
              </button>
            </div>
          ) : (
            items.map((profile) => <ProfileCard key={profile.id} profile={profile} />)
          )}
        </section>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => applyFilter({ page: page - 1 })}
              className="rounded-xl border border-[#dfd8ca] bg-white px-4 py-2 text-xs font-bold text-[#171614] disabled:opacity-40 dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
            >
              Previous
            </button>
            <span className="px-3 text-xs font-semibold text-stone-500">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => applyFilter({ page: page + 1 })}
              className="rounded-xl border border-[#dfd8ca] bg-white px-4 py-2 text-xs font-bold text-[#171614] disabled:opacity-40 dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
            >
              Next
            </button>
          </div>
        )}

        {/* Browse by State SEO Links */}
        <section className="mt-10 rounded-2xl border border-[#e6dfd3] bg-white p-5 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
          <h3 className="font-display text-lg font-bold text-[#171614] dark:text-white">
            Explore by State &amp; UT
          </h3>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            Jump straight to dedicated state report cards for MPs, MLAs &amp; district offices.
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-semibold">
            {[
              ["dl", "Delhi"],
              ["up", "Uttar Pradesh"],
              ["mh", "Maharashtra"],
              ["ka", "Karnataka"],
              ["hr", "Haryana"],
              ["tn", "Tamil Nadu"],
              ["rj", "Rajasthan"],
              ["gj", "Gujarat"],
              ["wb", "West Bengal"],
              ["br", "Bihar"],
              ["mp", "Madhya Pradesh"],
              ["kl", "Kerala"],
              ["tg", "Telangana"],
              ["ap", "Andhra Pradesh"],
              ["pb", "Punjab"],
              ["od", "Odisha"],
              ["as", "Assam"],
              ["jh", "Jharkhand"],
              ["cg", "Chhattisgarh"],
              ["uk", "Uttarakhand"],
              ["hp", "Himachal Pradesh"],
              ["jk", "Jammu & Kashmir"],
              ["ga", "Goa"],
            ].map(([code, name]) => (
              <Link
                key={code}
                href={`/state/${code}`}
                className="rounded-lg border border-[#e6dfd3] bg-[#faf8f4] px-2.5 py-1 text-stone-700 transition hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#141512] dark:text-stone-300"
              >
                {name}
              </Link>
            ))}
          </div>
        </section>

        {/* Helpful Action Banners */}
        <section className="mt-12 grid gap-4 md:grid-cols-2">
          <Link
            href="/who"
            className="group flex items-center justify-between gap-4 rounded-2xl border-2 border-[#d9480f]/30 bg-orange-50/80 p-5 transition hover:-translate-y-0.5 hover:border-[#d9480f] hover:shadow-md dark:border-orange-500/30 dark:bg-orange-500/10"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d9480f] text-white shadow-xs">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#171614] dark:text-white">
                  Facing a problem? Find who&apos;s responsible
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  Pick your issue to see which office is in charge, how to complain, and how
                  to escalate step by step.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#d9480f] transition-transform group-hover:translate-x-1" />
          </Link>

          <Link
            href="/for-leaders"
            className="group flex items-center justify-between gap-4 rounded-2xl border-2 border-teal-700/25 bg-teal-50/80 p-5 transition hover:-translate-y-0.5 hover:border-teal-700 hover:shadow-md dark:border-teal-500/30 dark:bg-teal-950/30"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0f766e] text-white shadow-xs">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#171614] dark:text-white">
                  How to be an accountable leader
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  A guide for MPs, MLAs &amp; district offices on transparency, public trust,
                  and verified clarifications.
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#0f766e] transition-transform group-hover:translate-x-1 dark:text-teal-400" />
          </Link>
        </section>
      </div>
    </div>
  );
}
