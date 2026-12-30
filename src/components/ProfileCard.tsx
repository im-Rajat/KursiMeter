"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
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
import { AvatarBadge } from "./AvatarBadge";
import { MeterGauge } from "./MeterGauge";

export function ProfileCard({ profile }: { profile: ProfileSummary }) {
  const { isComparing, toggleCompare } = useApp();
  const role = ROLE_META[profile.roleCategory];
  const comparing = isComparing(profile.slug);
  const tone = getScoreTone(profile.stats.bayesianScore);

  const posCount = profile.stats.topTags
    .filter((t) => t.sentiment === "positive")
    .reduce((a, t) => a + t.count, 0);
  const negCount = profile.stats.topTags
    .filter((t) => t.sentiment === "critical")
    .reduce((a, t) => a + t.count, 0);
  const totalSentiment = posCount + negCount;
  const posPct = totalSentiment > 0 ? Math.round((posCount / totalSentiment) * 100) : 50;

  // Deduplicate "Bikaner, Bikaner, Rajasthan" and "Rajya Sabha, Rajya Sabha, Kerala"
  const showConstituency =
    Boolean(profile.constituency) &&
    profile.constituency!.trim().toLowerCase() !== profile.district.trim().toLowerCase();
  const locationText = showConstituency
    ? `${profile.constituency}, ${profile.district}, ${profile.state}`
    : `${profile.district}, ${profile.state}`;

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-[#e6dfd3] bg-white p-3 shadow-[0_2px_10px_rgba(23,22,20,0.03)] transition hover:-translate-y-0.5 hover:border-[#d9480f]/50 hover:shadow-[0_10px_24px_rgba(23,22,20,0.07)] sm:p-4 dark:border-[#2d2e29] dark:bg-[#1a1b18] dark:hover:border-orange-500/50">
      {/* Top Badges Row */}
      <div className="flex items-center justify-between gap-1">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide sm:px-2 sm:text-[10px] ${
            profile.entityType === "office"
              ? "bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
              : "bg-orange-50 text-[#c2410c] dark:bg-orange-500/15 dark:text-orange-300"
          }`}
        >
          {profile.entityType === "office" ? (
            <Building2 className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
          ) : (
            <Landmark className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
          )}
          {role.shortLabel}
        </span>

        {profile.officialRecord.percentile !== null && (
          <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800 sm:px-2 sm:text-[10px] dark:bg-emerald-500/15 dark:text-emerald-300">
            <ShieldCheck className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
            Top {Math.max(1, 100 - profile.officialRecord.percentile)}%
          </span>
        )}
      </div>

      {/* Identity (clickable Avatar + Name) */}
      <Link
        href={`/profile/${profile.slug}`}
        className="mt-2.5 flex items-start gap-2.5 outline-none sm:items-center sm:gap-3"
      >
        <div className="shrink-0">
          <AvatarBadge
            title={profile.title}
            entityType={profile.entityType}
            roleCategory={profile.roleCategory}
            size="sm"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="line-clamp-2 font-display text-[13px] font-bold leading-snug text-[#171614] transition-colors group-hover:text-[#d9480f] sm:text-base dark:text-[#f5f3ee] dark:group-hover:text-orange-400">
            {profile.title}
          </div>
          <div className="mt-0.5 truncate text-[10px] font-medium text-stone-500 sm:text-[11px] dark:text-stone-400">
            {profile.partyOrDept}
          </div>
        </div>
      </Link>

      {/* Location */}
      <div className="mt-2 flex items-center gap-1 truncate text-[10px] text-stone-500 sm:text-[11px] dark:text-stone-400">
        <MapPin className="h-2.5 w-2.5 shrink-0 text-stone-400 sm:h-3 sm:w-3" />
        <span className="truncate">{locationText}</span>
      </div>

      {/* Score Strip: Ultra-compact single row on mobile; mini MeterGauge on desktop */}
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#efe9de] bg-[#faf8f4] px-2.5 py-2 sm:py-2.5 dark:border-stone-800 dark:bg-[#141512]">
        <div className="hidden sm:block">
          <MeterGauge score={profile.stats.bayesianScore} size="sm" />
        </div>

        {/* Mobile inline score */}
        <div className="flex items-baseline gap-1 sm:hidden">
          <span
            className={`text-sm font-extrabold tabular-nums ${
              profile.stats.bayesianScore !== null ? tone.text : "text-stone-400"
            }`}
          >
            {profile.stats.bayesianScore !== null
              ? profile.stats.bayesianScore.toFixed(1)
              : "--"}
          </span>
          <span className="text-[10px] font-semibold text-stone-400">/5</span>
        </div>

        <div className="text-right">
          {profile.stats.ratingCount === 0 ? (
            <div className="text-[10px] font-bold text-[#d9480f] sm:text-[11px] dark:text-orange-400">
              Be 1st
            </div>
          ) : profile.stats.ratingCount < 5 ? (
            <>
              <div className="text-[10px] font-bold tabular-nums text-stone-700 sm:text-[11px] dark:text-stone-200">
                {profile.stats.ratingCount}{" "}
                {profile.stats.ratingCount === 1 ? "vote" : "votes"}
              </div>
              <div className="hidden text-[9px] font-medium text-amber-700 sm:block dark:text-amber-400">
                Early signal
              </div>
            </>
          ) : (
            <>
              <div className="text-[10px] font-bold tabular-nums text-stone-700 sm:text-[11px] dark:text-stone-200">
                {profile.stats.ratingCount} votes
              </div>
              <div className="hidden text-[9px] font-medium text-stone-400 sm:block">
                {profile.stats.confidence} conf.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Desktop Sentiment Ratio Bar + Top Tag */}
      {totalSentiment > 0 && (
        <div className="mt-2 hidden sm:block">
          <div className="flex items-center justify-between text-[10px] font-semibold">
            <span className="text-emerald-700 dark:text-emerald-400">{posPct}% Praise</span>
            <span className="text-rose-700 dark:text-rose-400">{100 - posPct}% Concerns</span>
          </div>
          <div className="mt-1 flex h-1 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
            <div className="bg-emerald-600 dark:bg-emerald-500" style={{ width: `${posPct}%` }} />
            <div className="bg-rose-500 dark:bg-rose-400" style={{ width: `${100 - posPct}%` }} />
          </div>
        </div>
      )}

      {profile.stats.topTags.length > 0 && (
        <div className="mt-2 hidden flex-wrap gap-1 sm:flex">
          {profile.stats.topTags.slice(0, 2).map((tag) => (
            <span
              key={tag.label}
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                tag.sentiment === "positive"
                  ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-300"
              }`}
            >
              {tag.label} ({tag.count})
            </span>
          ))}
        </div>
      )}

      {/* Action Row */}
      <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-stone-100 pt-2.5 dark:border-stone-800">
        <button
          type="button"
          aria-label={`Compare ${profile.title}`}
          onClick={() =>
            toggleCompare({
              slug: profile.slug,
              title: profile.title,
              roleCategory: profile.roleCategory,
            })
          }
          className={`inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold transition sm:px-2 sm:text-[11px] ${
            comparing
              ? "bg-orange-100 text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300"
              : "text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800"
          }`}
        >
          {comparing ? (
            <>
              <Check className="h-3 w-3" /> <span className="hidden sm:inline">Added</span>
            </>
          ) : (
            <>
              <GitCompareArrows className="h-3 w-3" />{" "}
              <span className="hidden sm:inline">Compare</span>
            </>
          )}
        </button>

        <Link
          href={`/profile/${profile.slug}`}
          className="inline-flex items-center gap-1 rounded-lg bg-[#171614] px-2.5 py-1 text-[10px] font-bold text-white transition hover:bg-[#d9480f] sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-xs dark:bg-[#f5f3ee] dark:text-[#171614] dark:hover:bg-[#d9480f] dark:hover:text-white"
        >
          Rate
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    </article>
  );
}
