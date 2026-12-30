"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Award,
  Building2,
  Compass,
  Flame,
  Landmark,
  Layers,
  MessageSquareText,
  Search,
  Shield,
  SlidersHorizontal,
  TrendingDown,
  Trophy,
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
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { HeroSpotlightCard } from "./HeroSpotlightCard";
import { IndiaStateGrid } from "./IndiaStateGrid";
import { LiveActivityStrip } from "./LiveActivityStrip";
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
  const { dict } = useApp();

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
  const [suggestions, setSuggestions] = useState<ProfileSummary[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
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

  // Pulse highlights - never show misleading "0 votes" as "Most Active Chair"!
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

  // Debounced live autocomplete dropdown as user types (2+ chars)
  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSuggestLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await fetch(
          `/api/profiles?q=${encodeURIComponent(trimmed)}&limit=6&includeMeta=0`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        setSuggestions(data.items ?? []);
        setSuggestOpen(true);
      } catch {
        // aborted or network issue
      } finally {
        setSuggestLoading(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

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

  return (
    <div className="editorial-bg overflow-x-clip">
      {/* SPLIT EDITORIAL HERO */}
      <section className="mx-auto max-w-7xl px-4 pb-6 pt-5 sm:px-6 sm:pb-10 sm:pt-12">
        <div className="grid min-w-0 items-center gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* Left Column: Story + Instant Search + Actions */}
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-300/70 bg-orange-100/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#c2410c] sm:text-[11px] dark:border-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300">
              {dict.hero.badge}
            </div>

            <h1 className="mt-3 font-display text-[32px] font-bold leading-[1.08] tracking-tight text-[#171614] sm:mt-4 sm:text-6xl dark:text-[#f5f3ee]">
              {dict.hero.headlinePrefix}{" "}
              <span className="text-[#d9480f] italic">{dict.hero.headlineAccent}</span>
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
              Score your local <strong>MP, MLA, DM, GST Office, Police &amp; Municipal</strong>{" "}
              desk from real service experience - kept strictly separate from verified public
              records.
            </p>

            {/* Instant Search Bar with Live Autocomplete Dropdown */}
            <div ref={searchBoxRef} className="relative mt-6 max-w-xl">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSuggestOpen(false);
                  applyFilter({ q: searchInput, page: 1 });
                  document.getElementById("directory-list")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="flex items-center gap-2 rounded-2xl border-2 border-[#171614] bg-white p-1.5 shadow-[4px_4px_0_#171614] dark:border-stone-500 dark:bg-[#1a1b18] dark:shadow-[4px_4px_0_#d9480f]"
              >
                <Search className="ml-2.5 h-5 w-5 shrink-0 text-stone-400" />
                <input
                  value={searchInput}
                  onFocus={() => {
                    if (suggestions.length > 0 && searchInput.trim().length >= 2) {
                      setSuggestOpen(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSuggestOpen(false);
                  }}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    if (e.target.value.trim().length >= 2) setSuggestOpen(true);
                    else setSuggestOpen(false);
                  }}
                  placeholder={dict.hero.searchPlaceholder}
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent px-1 py-2 text-base text-[#171614] placeholder:text-stone-400 outline-none sm:text-sm dark:text-white"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput("");
                      setSuggestions([]);
                      setSuggestOpen(false);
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
                  {loading ? "Searching..." : dict.hero.findButton}
                </button>
              </form>

              {suggestOpen && searchInput.trim().length >= 2 && (
                <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border-2 border-[#171614] bg-white shadow-[6px_6px_0_rgba(23,22,20,0.18)] dark:border-stone-600 dark:bg-[#1a1b18]">
                  {suggestLoading && suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-xs font-medium text-stone-500">
                      Searching chairs...
                    </div>
                  ) : suggestions.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-stone-500 dark:text-stone-400">
                      No instant matches for &ldquo;{searchInput.trim()}&rdquo;. Press Enter to
                      search all filters.
                    </div>
                  ) : (
                    <>
                      <div className="divide-y divide-[#efe9de] dark:divide-stone-800">
                        {suggestions.map((p) => (
                          <Link
                            key={p.slug}
                            href={`/profile/${p.slug}`}
                            onClick={() => setSuggestOpen(false)}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 transition hover:bg-orange-50/70 dark:hover:bg-[#232420]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <AvatarBadge
                                title={p.title}
                                entityType={p.entityType}
                                roleCategory={p.roleCategory}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="truncate text-sm font-bold text-[#171614] dark:text-white">
                                  {p.title}
                                </div>
                                <div className="truncate text-[11px] text-stone-500 dark:text-stone-400">
                                  {ROLE_META[p.roleCategory].shortLabel} ·{" "}
                                  {p.constituency ? `${p.constituency}, ` : ""}
                                  {p.district}, {p.state}
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 text-[11px] font-bold text-[#d9480f]">
                              {p.stats.rawAverage !== null
                                ? `${p.stats.rawAverage.toFixed(1)}/5`
                                : "View →"}
                            </span>
                          </Link>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSuggestOpen(false);
                          applyFilter({ q: searchInput, page: 1 });
                          document
                            .getElementById("directory-list")
                            ?.scrollIntoView({ behavior: "smooth" });
                        }}
                        className="flex w-full items-center justify-center gap-1 border-t border-[#efe9de] bg-[#faf8f4] py-2 text-xs font-bold text-[#171614] hover:text-[#d9480f] dark:border-stone-800 dark:bg-[#141512] dark:text-stone-200"
                      >
                        See all results for &ldquo;{searchInput.trim()}&rdquo;
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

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
              {stats.totalRatings >= 50 ? (
                <span>
                  <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                    {stats.totalRatings.toLocaleString("en-IN")}
                  </strong>{" "}
                  Citizen Votes
                </span>
              ) : (
                <span>
                  <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                    {stats.mpCount.toLocaleString("en-IN")}
                  </strong>{" "}
                  MPs ·{" "}
                  <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                    {stats.mlaCount.toLocaleString("en-IN")}
                  </strong>{" "}
                  MLAs ·{" "}
                  <strong className="text-sm font-extrabold text-[#171614] dark:text-white">
                    {stats.officeCount.toLocaleString("en-IN")}
                  </strong>{" "}
                  Offices
                </span>
              )}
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

          {/* Right Column: Single Unified In-The-News Spotlight + Quick-Rate Card */}
          <div className="min-w-0">
            <HeroSpotlightCard
              items={featuredPool}
              onRated={(_slug, _score, updated) => {
                if (!updated) {
                  setStats((prev) => ({ ...prev, totalRatings: prev.totalRatings + 1 }));
                }
              }}
            />
          </div>
        </div>
      </section>

      <div className="mx-auto min-w-0 max-w-7xl px-4 sm:px-6">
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
                {pulse.highest.stats.bayesianScore?.toFixed(1) ?? "--"}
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
                {pulse.mostActive.stats.bayesianScore?.toFixed(1) ?? "--"}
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
                {pulse.lowest.stats.bayesianScore?.toFixed(1) ?? "--"}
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

        {/* Live Recent Activity Strip (hidden honestly if 0 votes) */}
        <LiveActivityStrip />

        {/* Clean, Non-Duplicate Directory Header + Filters + Sort Tabs */}
        <section id="directory-list" className="mt-10 scroll-mt-20 space-y-3">
          {/* Header Row: Title + Single Entity Switcher (All / Elected / Public Offices) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#171614] dark:text-white">
                {dict.filters.heading}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {dict.filters.subtitle}
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-[#dfd8ca] bg-[#faf8f4] p-1 dark:border-[#2d2e29] dark:bg-[#141512]">
              {(
                [
                  { value: "all", label: dict.filters.all, icon: Layers },
                  { value: "elected", label: dict.filters.elected, icon: Landmark },
                  { value: "office", label: dict.filters.offices, icon: Building2 },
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
          </div>

          {/* Single 3-Column Filter Card (Collapsible Drawer on Mobile!) */}
          <div className="rounded-2xl border border-[#e6dfd3] bg-white p-3.5 shadow-[3px_3px_0_rgba(23,22,20,0.06)] sm:p-4 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
            <div className="flex items-center justify-between gap-2 md:mb-3">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-stone-400">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#d9480f]" />
                {dict.filters.label}
                {activeChips.length > 0 && (
                  <span className="rounded-full bg-[#d9480f] px-1.5 py-0.5 text-[9px] font-bold text-white">
                    {activeChips.length}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFiltersOpen((o) => !o)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#dfd8ca] bg-[#faf8f4] px-2.5 py-1 text-[11px] font-bold text-[#171614] md:hidden dark:border-stone-700 dark:bg-[#111210] dark:text-stone-200"
              >
                {filtersOpen ? "Hide Filters" : "Filter"}
              </button>
            </div>

            <div className={`${filtersOpen ? "mt-3 grid" : "hidden"} gap-3 md:mt-0 md:grid md:grid-cols-3`}>
              <div>
                <label
                  htmlFor="filter-state"
                  className="mb-1 block text-[11px] font-bold text-stone-600 dark:text-stone-300"
                >
                  {dict.filters.state}
                </label>
                <select
                  id="filter-state"
                  value={stateFilter}
                  onChange={(e) =>
                    applyFilter({ state: e.target.value, district: "all", page: 1 })
                  }
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-base font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] sm:text-xs dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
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
                  {dict.filters.district}
                </label>
                <select
                  id="filter-district"
                  value={districtFilter}
                  onChange={(e) => applyFilter({ district: e.target.value, page: 1 })}
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-base font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] sm:text-xs dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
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
                  {dict.filters.role}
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
                  className="w-full rounded-xl border border-[#dfd8ca] bg-[#faf8f4] px-3 py-2.5 text-base font-semibold text-[#171614] outline-none transition focus:border-[#d9480f] sm:text-xs dark:border-stone-700 dark:bg-[#111210] dark:text-stone-100"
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

          {/* 3. One-Click Sort Tabs (single scrollable line on mobile) + Live Result Count */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-[#dfd8ca] bg-white p-1 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
              {SORT_TABS.map((tab) => {
                const active = sort === tab.value;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => applyFilter({ sort: tab.value, page: 1 })}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition sm:gap-1.5 sm:px-3 sm:text-xs ${
                      active
                        ? "bg-[#171614] text-white dark:bg-[#d9480f]"
                        : "text-stone-600 hover:bg-[#f6f2ea] hover:text-[#171614] dark:text-stone-300 dark:hover:bg-[#111210]"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" />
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
              {stateFilter !== "all" && districtFilter !== "all" && (
                <Link
                  href={`/area/${encodeURIComponent(
                    stateFilter.toLowerCase().replace(/\s+/g, "-")
                  )}/${encodeURIComponent(
                    districtFilter.toLowerCase().replace(/\s+/g, "-")
                  )}`}
                  className="mr-3 inline-flex items-center gap-1 rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-[#c2410c] hover:underline dark:bg-orange-500/15 dark:text-orange-300"
                >
                  Open Area Scorecard →
                </Link>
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

        {/* Compact Responsive Grid: 2-up on Mobile, 3-up on Desktop */}
        <section
          className={`mt-4 grid grid-cols-2 gap-2.5 sm:mt-5 sm:gap-4 lg:grid-cols-3 transition-opacity ${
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

        {/* Interactive India State Tile Map + SEO State Links */}
        <IndiaStateGrid />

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
