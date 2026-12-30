"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Copy,
  GitCompareArrows,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { ProfileSummary } from "@/lib/types";
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { CompareShareButton } from "./CompareShareButton";

interface CompareClientProps {
  initialProfiles: ProfileSummary[];
  initialSlugParam?: string;
}

export function CompareClient({ initialProfiles }: CompareClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { compareList, removeCompare, clearCompare, showToast } = useApp();

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);
  const [loadedProfiles, setLoadedProfiles] = useState<Record<string, ProfileSummary>>(() => {
    const map: Record<string, ProfileSummary> = {};
    for (const p of initialProfiles) map[p.slug] = p;
    return map;
  });

  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<ProfileSummary[]>([]);
  const [searching, setSearching] = useState(false);

  // Sync URL slugs or floating Compare tray
  useEffect(() => {
    const paramSlugs = searchParams.get("slugs");
    const target = paramSlugs
      ? paramSlugs
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 3)
      : compareList.map((c) => c.slug).slice(0, 3);
    setSelectedSlugs(target);

    // Hydrate any slugs not in initialProfiles via /api/profiles/[slug]
    const missing = target.filter((s) => !loadedProfiles[s]);
    if (missing.length > 0) {
      Promise.all(
        missing.map(async (s) => {
          const res = await fetch(`/api/profiles/${encodeURIComponent(s)}`);
          return res.ok ? ((await res.json()) as ProfileSummary) : null;
        })
      ).then((fetched) => {
        setLoadedProfiles((prev) => {
          const next = { ...prev };
          for (const item of fetched) {
            if (item) next[item.slug] = item;
          }
          return next;
        });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // Live search across ALL 8,000+ profiles
  useEffect(() => {
    const q = searchText.trim();
    if (q.length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/profiles?q=${encodeURIComponent(q)}&limit=8`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.items ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchText]);

  function applySlugs(slugs: string[]) {
    const clean = slugs.slice(0, 3);
    setSelectedSlugs(clean);
    router.replace(
      clean.length > 0
        ? `/compare?slugs=${encodeURIComponent(clean.join(","))}`
        : "/compare",
      { scroll: false }
    );
  }

  function addProfile(profile: ProfileSummary) {
    if (selectedSlugs.includes(profile.slug)) return;
    if (selectedSlugs.length >= 3) {
      showToast("You can compare up to 3 profiles at once.");
      return;
    }
    setLoadedProfiles((prev) => ({ ...prev, [profile.slug]: profile }));
    setSearchText("");
    setSearchResults([]);
    applySlugs([...selectedSlugs, profile.slug]);
  }

  function removeSlug(slug: string) {
    removeCompare(slug);
    applySlugs(selectedSlugs.filter((s) => s !== slug));
  }

  const compared = selectedSlugs
    .map((s) => loadedProfiles[s])
    .filter((p): p is ProfileSummary => Boolean(p));

  const gridColsClass =
    compared.length === 1
      ? "grid-cols-1 max-w-md"
      : compared.length === 2
        ? "grid-cols-1 md:grid-cols-2"
        : "grid-cols-1 lg:grid-cols-3";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
            <GitCompareArrows className="h-3.5 w-3.5" />
            Side-by-Side Comparison
          </div>
          <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] dark:text-white">
            Compare Chairs &amp; Offices
          </h1>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Search across all MPs, MLAs, and District Offices to compare up to 3 side-by-side.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {compared.length > 0 && (
            <>
              <CompareShareButton profiles={compared} />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    showToast("Comparison link copied!");
                  } catch {
                    showToast("Copy failed - copy the address bar URL.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd4c6] bg-white px-3.5 py-2 text-xs font-bold text-[#171614] hover:bg-stone-50 dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Share Link
              </button>
              <button
                type="button"
                onClick={() => {
                  clearCompare();
                  applySlugs([]);
                }}
                className="rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30"
              >
                Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Live Search Picker across 8,000+ profiles */}
      <div className="relative mt-6 rounded-2xl border border-[#e6dfd3] bg-white p-4 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]">
        <div className="flex items-center gap-2 rounded-xl border border-[#e0d8cb] bg-[#faf8f4] px-3 py-2 dark:border-stone-700 dark:bg-[#111210]">
          <Search className="h-4 w-4 text-stone-400" />
          <input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={`Search any MP, MLA, DM, GST, Police, or city to add (${selectedSlugs.length}/3)...`}
            className="flex-1 bg-transparent text-sm text-[#171614] outline-none placeholder:text-stone-400 dark:text-white"
          />
          {searching && <span className="text-xs text-stone-400">Searching...</span>}
        </div>

        {searchResults.length > 0 && (
          <div className="mt-2 divide-y divide-stone-100 rounded-xl border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-700 dark:bg-[#141512]">
            {searchResults.map((p) => (
              <button
                key={p.slug}
                type="button"
                onClick={() => addProfile(p)}
                className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs hover:bg-orange-50/70 dark:hover:bg-stone-800"
              >
                <div className="min-w-0">
                  <div className="truncate font-bold text-[#171614] dark:text-white">
                    {p.title}
                  </div>
                  <div className="truncate text-stone-500">
                    {ROLE_META[p.roleCategory].shortLabel} · {p.district}, {p.state}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-[#171614] px-2.5 py-1 font-bold text-white dark:bg-[#d9480f]">
                  + Add
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Responsive Grid */}
      {compared.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#d6cec0] bg-white px-6 py-16 text-center dark:border-stone-700 dark:bg-[#1a1b18]">
          <GitCompareArrows className="mx-auto h-10 w-10 text-stone-300 dark:text-stone-600" />
          <p className="mt-3 font-display text-lg font-bold text-[#171614] dark:text-white">
            Select up to 3 chairs to compare
          </p>
          <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
            Search above or click <strong>Compare</strong> on any report card in Explore.
          </p>
        </div>
      ) : (
        <div className={`mt-6 grid gap-4 ${gridColsClass}`}>
          {compared.map((p) => {
            const role = ROLE_META[p.roleCategory];
            const tone = getScoreTone(p.stats.bayesianScore);
            return (
              <div
                key={p.slug}
                className="flex min-w-0 flex-col rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${role.badgeClass}`}>
                    {role.shortLabel}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.title}`}
                    onClick={() => removeSlug(p.slug)}
                    className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-2.5 flex items-center gap-3">
                  <AvatarBadge
                    title={p.title}
                    entityType={p.entityType}
                    roleCategory={p.roleCategory}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <Link
                      href={`/profile/${p.slug}`}
                      className="block font-display text-lg font-bold leading-snug text-[#171614] hover:text-[#d9480f] dark:text-white"
                    >
                      {p.title}
                    </Link>
                    <p className="truncate text-xs text-stone-500 dark:text-stone-400">
                      {p.partyOrDept} · {p.district}, {p.state}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className={`rounded-xl border p-3 ${tone.bg} ${tone.border}`}>
                    <div className="text-[10px] font-bold uppercase text-stone-500">
                      Meter Score
                    </div>
                    <div className={`mt-1 text-2xl font-extrabold tabular-nums ${tone.text}`}>
                      {p.stats.bayesianScore !== null ? p.stats.bayesianScore.toFixed(1) : "--"}
                    </div>
                    <div className="text-[10px] text-stone-500">
                      {p.stats.ratingCount} votes
                    </div>
                  </div>
                  <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3 dark:border-teal-500/30 dark:bg-teal-950/30">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-teal-800 dark:text-teal-300">
                      <ShieldCheck className="h-3 w-3" /> Record
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-teal-950 dark:text-teal-100">
                      {p.officialRecord.percentile !== null
                        ? `Top ${Math.max(1, 100 - p.officialRecord.percentile)}%`
                        : "Info Only"}
                    </div>
                    <div className="text-[10px] text-teal-700/80">
                      {p.stats.confidence} conf.
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                  {p.stats.criteriaAverages.map((c) => (
                    <div key={c.key} className="text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="truncate text-stone-600 dark:text-stone-300">
                          {c.label}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-[#171614] dark:text-white">
                          {c.average !== null ? c.average.toFixed(1) : "--"}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
                        <div
                          className="h-full rounded-full bg-[#d9480f]"
                          style={{
                            width: c.average !== null ? `${(c.average / 5) * 100}%` : "0%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <Link
                  href={`/profile/${p.slug}`}
                  className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl bg-[#171614] py-2 text-xs font-bold text-white hover:bg-[#d9480f] dark:bg-[#f5f3ee] dark:text-[#171614]"
                >
                  Open Report Card
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
