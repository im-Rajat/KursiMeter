"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Building2,
  Flame,
  Landmark,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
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
  };
}

export function DirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialTotalPages,
  initialStats,
  initialFacets,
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

  const availableDistricts =
    stateFilter !== "all"
      ? facets.districtsByState[stateFilter] ?? []
      : facets.allDistricts;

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
      setStats(data.directoryStats);
      setFacets(data.facets);
    } finally {
      setLoading(false);
    }
  }

  // Sync if navigated here with ?q= (e.g. clicking a PIN badge from profile page)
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

  function applyFilter(overrides: Partial<{
    q: string;
    entityType: EntityType | "all";
    state: string;
    district: string;
    role: RoleCategory | "all";
    sort: SortOption;
    page: number;
  }>) {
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
    <div>
      {/* Hero Banner */}
      <section className="hero-grid px-4 pb-20 pt-12 text-white sm:px-6 sm:pt-16">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-amber-300 backdrop-blur-xs">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Non-Partisan · Dual Score Axis · Phase 1 Demo
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Rate &amp; Compare India&apos;s{" "}
            <span className="text-amber-400 whitespace-nowrap">Chairs &amp; Offices</span>
          </h1>
          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            From your local <strong className="text-white">MP &amp; MLA</strong> to{" "}
            <strong className="text-white">DM / Collector, GST Office, Police &amp; Municipal</strong>{" "}
            desks. Score on a strict <strong className="text-amber-300">0.0–5.0</strong> scale,
            separate from verified public records.
          </p>

          {/* Search Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              applyFilter({ q: searchInput, page: 1 });
            }}
            className="mx-auto mt-7 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl"
          >
            <Search className="ml-2 h-5 w-5 shrink-0 text-slate-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, district, office, role, or 6-digit PIN (e.g., 201301)..."
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-slate-900 placeholder:text-slate-400 outline-none"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput("");
                  applyFilter({ q: "", page: 1 });
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
            >
              Search
            </button>
          </form>

          {/* Quick-Try PIN Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="font-semibold text-slate-400">Try PIN:</span>
            {QUICK_TRY_PINS.map((p) => (
              <button
                key={p.pin}
                type="button"
                onClick={() => {
                  setSearchInput(p.pin);
                  applyFilter({ q: p.pin, page: 1 });
                }}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 font-medium text-slate-200 transition hover:border-amber-400/60 hover:bg-amber-400/20 hover:text-white"
              >
                {p.pin} {p.city}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Content Container */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* 6-Card Floating KPI Strip */}
        <section className="-mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Demo Profiles", value: stats.totalProfiles, icon: Layers, color: "text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-300" },
            { label: "Lok Sabha MPs", value: stats.mpCount, icon: Landmark, color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-300" },
            { label: "Assembly MLAs", value: stats.mlaCount, icon: Users, color: "text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-300" },
            { label: "Public Offices", value: stats.officeCount, icon: Building2, color: "text-teal-600 bg-teal-50 dark:bg-teal-500/15 dark:text-teal-300" },
            { label: `States (${stats.districtCount} Districts)`, value: stats.stateCount, icon: MapIcon, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-300" },
            { label: "Citizen Ratings", value: stats.totalRatings, icon: Star, color: "text-rose-600 bg-rose-50 dark:bg-rose-500/15 dark:text-rose-300" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-md dark:border-slate-800 dark:bg-[#111a2b]"
            >
              <div className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${kpi.color}`}>
                <kpi.icon className="h-4 w-4" />
              </div>
              <div className="mt-2.5 text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {kpi.value}
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {kpi.label}
              </div>
            </div>
          ))}
        </section>

        {/* Entity Type Toggle */}
        <section className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
            {(
              [
                ["all", "All Chairs", Layers],
                ["elected", "Elected (MP / MLA / Corp.)", Landmark],
                ["office", "Public Offices (DM / GST / Police / Muni)", Building2],
              ] as const
            ).map(([val, label, Icon]) => {
              const active = entityType === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    applyFilter({
                      entityType: val,
                      role: "all",
                      page: 1,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-[#0b1a2e] text-white shadow-sm dark:bg-amber-400 dark:text-slate-950"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Filter Bar */}
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                State / UT
              </label>
              <select
                value={stateFilter}
                onChange={(e) =>
                  applyFilter({ state: e.target.value, district: "all", page: 1 })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="all">All States</option>
                {facets.states.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                District
              </label>
              <select
                value={districtFilter}
                onChange={(e) => applyFilter({ district: e.target.value, page: 1 })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="all">All Districts</option>
                {availableDistricts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Role Category
              </label>
              <select
                value={roleFilter}
                onChange={(e) =>
                  applyFilter({ role: e.target.value as RoleCategory | "all", page: 1 })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="all">All Roles</option>
                {Object.entries(ROLE_META).map(([key, meta]) => (
                  <option key={key} value={key}>
                    {meta.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    applyFilter({ q: "", page: 1 });
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Search: {query} <X className="h-3 w-3" />
                </button>
              )}
              {entityType !== "all" && (
                <button
                  type="button"
                  onClick={() => applyFilter({ entityType: "all", page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {entityType === "elected" ? "Elected" : "Public Offices"}{" "}
                  <X className="h-3 w-3" />
                </button>
              )}
              {stateFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => applyFilter({ state: "all", district: "all", page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {stateFilter} <X className="h-3 w-3" />
                </button>
              )}
              {districtFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => applyFilter({ district: "all", page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {districtFilter} <X className="h-3 w-3" />
                </button>
              )}
              {roleFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => applyFilter({ role: "all", page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {ROLE_META[roleFilter].shortLabel} <X className="h-3 w-3" />
                </button>
              )}
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-bold text-rose-600 hover:underline dark:text-rose-400"
              >
                Clear All
              </button>
            </div>
          )}
        </section>

        {/* Sort Pills & Count */}
        <section className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
            {(
              [
                ["trending", "Trending", Flame],
                ["top_rated", "Top Rated", Trophy],
                ["lowest_rated", "Lowest Rated", TrendingDown],
                ["most_reviewed", "Most Reviewed", MessageSquareText],
                ["record", "Official Record", ShieldCheck],
              ] as const
            ).map(([val, label, Icon]) => {
              const active = sort === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => applyFilter({ sort: val, page: 1 })}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? val === "record"
                        ? "bg-teal-600 text-white"
                        : "bg-[#0b1a2e] text-white dark:bg-amber-400 dark:text-slate-950"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing <strong className="text-slate-800 dark:text-white">{total}</strong>{" "}
            {total === 1 ? "profile" : "profiles"}
            {(sort === "top_rated" || sort === "lowest_rated") && (
              <span className="ml-1.5 text-amber-600 dark:text-amber-400">
                (5+ ratings prioritized)
              </span>
            )}
          </div>
        </section>

        {/* Grid */}
        <section
          className={`mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 transition-opacity ${
            loading ? "opacity-60" : "opacity-100"
          }`}
        >
          {items.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#111a2b]">
              <p className="text-base font-bold text-slate-800 dark:text-white">
                No matching officials or offices found
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Try clearing filters or search another PIN code (e.g., 201301, 221001, 560001).
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 rounded-full bg-[#0b1a2e] px-5 py-2 text-xs font-bold text-white dark:bg-amber-400 dark:text-slate-950"
              >
                Reset Filters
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
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Previous
            </button>
            <span className="px-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => applyFilter({ page: page + 1 })}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
