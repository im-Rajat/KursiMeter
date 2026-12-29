"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CalendarClock,
  Check,
  GitCompareArrows,
  Landmark,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { ProfileSummary } from "@/lib/types";
import { useApp } from "./AppProvider";

function getInitials(title: string): string {
  const cleaned = title.replace(/\(Demo\)/gi, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function ProfileCard({ profile }: { profile: ProfileSummary }) {
  const { isComparing, toggleCompare } = useApp();
  const role = ROLE_META[profile.roleCategory];
  const scoreTone = getScoreTone(profile.stats.bayesianScore);
  const comparing = isComparing(profile.slug);

  return (
    <article
      className={`group flex h-full flex-col rounded-2xl border border-slate-200 border-t-4 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-[#111a2b] ${role.borderClass}`}
    >
      {/* Top Row: Entity Badge + Term/Record Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${role.badgeClass}`}
        >
          {profile.entityType === "elected" ? (
            <Landmark className="h-3 w-3" />
          ) : (
            <Building2 className="h-3 w-3" />
          )}
          {profile.entityType === "elected" ? "Elected Representative" : "Public Office"}
        </span>

        {profile.currentTenure && (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <CalendarClock className="h-2.5 w-2.5" />
            {profile.currentTenure.termLabel}
          </span>
        )}
      </div>

      {/* Main Identity + Dual Score Box */}
      <div className="mt-3.5 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold shadow-xs ${role.avatarBgClass}`}
          >
            {profile.entityType === "office" ? (
              <Building2 className="h-5 w-5" />
            ) : (
              getInitials(profile.title)
            )}
          </div>
          <div className="min-w-0">
            <Link
              href={`/profile/${profile.slug}`}
              className="block text-[15px] font-extrabold leading-snug text-slate-900 transition-colors hover:text-amber-600 dark:text-white dark:hover:text-amber-400"
            >
              {profile.title}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${role.badgeClass}`}>
                {role.shortLabel}
              </span>
              <span className="truncate text-slate-500 dark:text-slate-400">
                {profile.partyOrDept}
              </span>
            </div>
          </div>
        </div>

        {/* Score Box */}
        <div className="shrink-0 text-right">
          <div
            className={`inline-flex h-11 min-w-[56px] items-center justify-center rounded-xl border px-2 text-lg font-extrabold tabular-nums ${scoreTone.bg} ${scoreTone.border} ${scoreTone.text}`}
          >
            {profile.stats.bayesianScore !== null
              ? profile.stats.bayesianScore.toFixed(1)
              : "—"}
          </div>
          <div className="mt-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
            {profile.stats.ratingCount}{" "}
            {profile.stats.ratingCount === 1 ? "rating" : "ratings"}
          </div>
        </div>
      </div>

      {/* Location + PINs */}
      <div className="mt-3.5 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
        <div className="flex items-start gap-1.5">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="leading-snug">
            {profile.constituency ? `${profile.constituency} · ` : ""}
            {profile.district}, {profile.state}
          </span>
        </div>
        {profile.pinCodes.length > 0 && (
          <div className="pl-5 text-[11px] text-slate-400 dark:text-slate-500">
            PIN: {profile.pinCodes.slice(0, 4).join(", ")}
          </div>
        )}
      </div>

      {/* Dual Axis Micro-Badge (when Official Record percentile exists) */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {profile.officialRecord.percentile !== null && (
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
            <ShieldCheck className="h-3 w-3" />
            Record: Top {Math.max(1, 100 - profile.officialRecord.percentile)}%
          </span>
        )}
        {!profile.stats.meetsRankingThreshold && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Needs {5 - profile.stats.ratingCount} more for ranking
          </span>
        )}
        {profile.tenures.length > 1 && (
          <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-800 dark:bg-purple-500/15 dark:text-purple-300">
            {profile.tenures.length} tenures logged
          </span>
        )}
      </div>

      {/* Top Citizen Tags */}
      <div className="mt-3 flex min-h-[26px] flex-wrap gap-1.5">
        {profile.stats.topTags.length === 0 ? (
          <span className="text-[11px] italic text-slate-400">No citizen tags yet</span>
        ) : (
          profile.stats.topTags.slice(0, 2).map((tag) => (
            <span
              key={tag.label}
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                tag.sentiment === "positive"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              }`}
            >
              {tag.label} ({tag.count})
            </span>
          ))
        )}
      </div>

      {/* Footer Actions */}
      <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
        <button
          type="button"
          onClick={() =>
            toggleCompare({
              slug: profile.slug,
              title: profile.title,
              roleCategory: profile.roleCategory,
            })
          }
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-semibold transition ${
            comparing
              ? "border-amber-400 bg-amber-50 text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
              : "border-slate-200 text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          {comparing ? (
            <>
              <Check className="h-3.5 w-3.5" /> Comparing
            </>
          ) : (
            <>
              <GitCompareArrows className="h-3.5 w-3.5" /> + Compare
            </>
          )}
        </button>

        <Link
          href={`/profile/${profile.slug}`}
          className="inline-flex items-center gap-1 font-bold text-slate-800 transition-colors group-hover:text-amber-600 dark:text-slate-200 dark:group-hover:text-amber-400"
        >
          View Profile
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
