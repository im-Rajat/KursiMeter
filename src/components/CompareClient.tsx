"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  Copy,
  GitCompareArrows,
  ShieldCheck,
  X,
} from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { ProfileSummary } from "@/lib/types";
import { useApp } from "./AppProvider";

interface CompareClientProps {
  allProfiles: ProfileSummary[];
}

const PRESETS = [
  {
    label: "Noida Chair Trio (MLA vs DM vs GST)",
    slugs: [
      "demo-mla-noida-vidhan-sabha",
      "office-dm-gautam-buddha-nagar",
      "office-gst-ward-gautam-buddha-nagar",
    ],
  },
  {
    label: "Varanasi (MP vs DM vs Police)",
    slugs: [
      "demo-mp-varanasi-lok-sabha",
      "office-dm-varanasi",
      "office-police-commissioner-varanasi",
    ],
  },
  {
    label: "Compare GST Offices (Noida vs Bengaluru)",
    slugs: [
      "office-gst-ward-gautam-buddha-nagar",
      "office-gst-bengaluru-urban",
    ],
  },
];

export function CompareClient({ allProfiles }: CompareClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { compareList, removeCompare, clearCompare, showToast } = useApp();

  const [selectedSlugs, setSelectedSlugs] = useState<string[]>([]);

  useEffect(() => {
    const paramSlugs = searchParams.get("slugs");
    if (paramSlugs) {
      const list = paramSlugs
        .split(",")
        .map((s) => s.trim())
        .filter((s) => allProfiles.some((p) => p.slug === s))
        .slice(0, 3);
      setSelectedSlugs(list);
    } else if (compareList.length > 0) {
      setSelectedSlugs(compareList.map((c) => c.slug).slice(0, 3));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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

  function addSlug(slug: string) {
    if (!slug || selectedSlugs.includes(slug)) return;
    if (selectedSlugs.length >= 3) {
      showToast("You can compare up to 3 profiles at once.");
      return;
    }
    applySlugs([...selectedSlugs, slug]);
  }

  function removeSlug(slug: string) {
    removeCompare(slug);
    applySlugs(selectedSlugs.filter((s) => s !== slug));
  }

  const compared = selectedSlugs
    .map((s) => allProfiles.find((p) => p.slug === s))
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
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
            <GitCompareArrows className="h-3.5 w-3.5" />
            Side-by-Side Comparison
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Compare Chairs &amp; Offices
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Compare up to 3 MPs, MLAs, or public offices responsively — no horizontal clipping.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {compared.length > 0 && (
            <>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    showToast("Comparison link copied!");
                  } catch {
                    showToast("Copy failed — copy the address bar URL.");
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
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
                className="rounded-full border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
              >
                Clear All
              </button>
            </>
          )}
        </div>
      </div>

      {/* Picker + Presets */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <select
            defaultValue=""
            onChange={(e) => {
              addSlug(e.target.value);
              e.target.value = "";
            }}
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="">+ Add an MP, MLA, or Public Office ({selectedSlugs.length}/3)...</option>
            {allProfiles
              .filter((p) => !selectedSlugs.includes(p.slug))
              .map((p) => (
                <option key={p.slug} value={p.slug}>
                  [{ROLE_META[p.roleCategory].shortLabel}] {p.title} ({p.district})
                </option>
              ))}
          </select>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-400">Quick presets:</span>
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applySlugs(preset.slugs)}
              className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 font-semibold text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Responsive Comparison Grid */}
      {compared.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-[#111a2b]">
          <GitCompareArrows className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p className="mt-3 text-base font-extrabold text-slate-800 dark:text-white">
            Select up to 3 chairs to compare
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pick from the dropdown above, tap a quick preset, or click <strong>+ Compare</strong> on directory cards.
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
                className={`flex min-w-0 flex-col rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111a2b] ${role.borderClass}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${role.badgeClass}`}>
                    {role.shortLabel}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.title}`}
                    onClick={() => removeSlug(p.slug)}
                    className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <Link
                  href={`/profile/${p.slug}`}
                  className="mt-2.5 text-base font-extrabold leading-snug text-slate-900 hover:text-amber-600 dark:text-white"
                >
                  {p.title}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {p.partyOrDept} · {p.district}, {p.state}
                </p>

                {/* Scores */}
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className={`rounded-xl border p-3 ${tone.bg} ${tone.border}`}>
                    <div className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Bayesian Score
                    </div>
                    <div className={`mt-1 text-2xl font-extrabold tabular-nums ${tone.text}`}>
                      {p.stats.bayesianScore !== null ? p.stats.bayesianScore.toFixed(1) : "—"}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Raw:{" "}
                      {p.stats.rawAverage !== null ? p.stats.rawAverage.toFixed(1) : "—"} ·{" "}
                      {p.stats.ratingCount} votes
                    </div>
                  </div>

                  <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3 dark:border-teal-500/30 dark:bg-teal-500/10">
                    <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-teal-700 dark:text-teal-300">
                      <ShieldCheck className="h-3 w-3" /> Record
                    </div>
                    <div className="mt-1 text-lg font-extrabold text-teal-900 dark:text-teal-100">
                      {p.officialRecord.percentile !== null
                        ? `Top ${Math.max(1, 100 - p.officialRecord.percentile)}%`
                        : "Info Only"}
                    </div>
                    <div className="text-[10px] text-teal-700/80 dark:text-teal-300/80">
                      {p.stats.confidence} conf.
                    </div>
                  </div>
                </div>

                {/* Sub-Criteria */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Sub-Criteria
                  </div>
                  {p.stats.criteriaAverages.map((c) => (
                    <div key={c.key} className="text-xs">
                      <div className="flex justify-between gap-2">
                        <span className="truncate text-slate-600 dark:text-slate-300">
                          {c.label}
                        </span>
                        <span className="shrink-0 font-bold tabular-nums text-slate-800 dark:text-white">
                          {c.average !== null ? `${c.average.toFixed(1)}` : "—"}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-amber-400"
                          style={{
                            width: c.average !== null ? `${(c.average / 5) * 100}%` : "0%",
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Top Tags */}
                <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-400">
                    Top Tags
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.stats.topTags.length === 0 ? (
                      <span className="text-[11px] italic text-slate-400">None yet</span>
                    ) : (
                      p.stats.topTags.slice(0, 3).map((t) => (
                        <span
                          key={t.label}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            t.sentiment === "positive"
                              ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-rose-50 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300"
                          }`}
                        >
                          {t.label} ({t.count})
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <Link
                  href={`/profile/${p.slug}`}
                  className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  Open Full Profile &amp; Rate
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
