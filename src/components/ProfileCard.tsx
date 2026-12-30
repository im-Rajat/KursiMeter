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
import type { ProfileSummary } from "@/lib/types";
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { MeterGauge } from "./MeterGauge";

export function ProfileCard({ profile }: { profile: ProfileSummary }) {
  const { isComparing, toggleCompare } = useApp();
  const role = ROLE_META[profile.roleCategory];
  const comparing = isComparing(profile.slug);

  const posCount = profile.stats.topTags
    .filter((t) => t.sentiment === "positive")
    .reduce((a, t) => a + t.count, 0);
  const negCount = profile.stats.topTags
    .filter((t) => t.sentiment === "critical")
    .reduce((a, t) => a + t.count, 0);
  const totalSentiment = posCount + negCount;
  const posPct = totalSentiment > 0 ? Math.round((posCount / totalSentiment) * 100) : 50;

  return (
    <article className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-[0_2px_10px_rgba(23,22,20,0.03)] transition hover:-translate-y-0.5 hover:border-[#d9480f]/50 hover:shadow-[0_10px_28px_rgba(23,22,20,0.07)] sm:flex-row sm:items-stretch dark:border-[#2d2e29] dark:bg-[#1a1b18] dark:hover:border-orange-500/50">
      {/* Left: Live Semicircular KursiMeter Dial */}
      <div className="flex shrink-0 flex-row items-center justify-between gap-3 rounded-xl border border-[#efe9de] bg-[#faf8f4] px-4 py-3 sm:w-[146px] sm:flex-col sm:justify-center sm:text-center dark:border-stone-800 dark:bg-[#141512]">
        <MeterGauge score={profile.stats.bayesianScore} size="sm" />
        <div className="text-right sm:text-center">
          {profile.stats.ratingCount === 0 ? (
            <>
              <div className="text-[11px] font-bold text-[#d9480f] dark:text-orange-400">
                Be 1st to rate
              </div>
              <div className="text-[10px] font-medium text-stone-400">
                {profile.officialRecord.percentile !== null
                  ? `Record: Top ${Math.max(1, 100 - profile.officialRecord.percentile)}%`
                  : "Open for votes"}
              </div>
            </>
          ) : profile.stats.ratingCount < 5 ? (
            <>
              <div className="text-[11px] font-bold tabular-nums text-stone-700 dark:text-stone-200">
                {profile.stats.ratingCount}{" "}
                {profile.stats.ratingCount === 1 ? "vote" : "votes"}
              </div>
              <div className="text-[10px] font-medium text-amber-700 dark:text-amber-400">
                Early signal
              </div>
            </>
          ) : (
            <>
              <div className="text-[11px] font-bold tabular-nums text-stone-700 dark:text-stone-200">
                {profile.stats.ratingCount} votes
              </div>
              <div className="text-[10px] font-medium text-stone-400">
                {profile.stats.confidence} conf.
              </div>
            </>
          )}
        </div>
      </div>

      {/* Right: Clean Report-Card Details */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
              profile.entityType === "office"
                ? "bg-teal-50 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
                : "bg-orange-50 text-[#c2410c] dark:bg-orange-500/15 dark:text-orange-300"
            }`}
          >
            {profile.entityType === "office" ? (
              <Building2 className="h-3 w-3" />
            ) : (
              <Landmark className="h-3 w-3" />
            )}
            {role.shortLabel}
          </span>
          {profile.currentTenure && (
            <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
              {profile.currentTenure.termLabel}
            </span>
          )}
          {profile.officialRecord.percentile !== null && (
            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              Top {Math.max(1, 100 - profile.officialRecord.percentile)}% Record
            </span>
          )}
        </div>

        <Link
          href={`/profile/${profile.slug}`}
          className="mt-2 flex items-center gap-3 outline-none"
        >
          <AvatarBadge
            title={profile.title}
            entityType={profile.entityType}
            roleCategory={profile.roleCategory}
            size="md"
          />
          <div className="min-w-0">
            <span className="block font-display text-lg font-bold leading-snug text-[#171614] transition-colors group-hover:text-[#d9480f] dark:text-[#f5f3ee] dark:group-hover:text-orange-400">
              {profile.title}
            </span>
            <div className="mt-0.5 truncate text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {profile.partyOrDept}
            </div>
          </div>
        </Link>

        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-500 dark:text-stone-400">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3 text-stone-400" />
            {profile.constituency ? `${profile.constituency}, ` : ""}
            {profile.district}, {profile.state}
          </span>
          {profile.pinCodes.length > 0 && (
            <span className="text-[11px] text-stone-400">
              · PIN {profile.pinCodes[0]}
              {profile.pinCodes.length > 1 ? `+${profile.pinCodes.length - 1}` : ""}
            </span>
          )}
        </div>

        {/* Sentiment Pulse Ratio Bar */}
        {totalSentiment > 0 && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-[10px] font-semibold">
              <span className="text-emerald-700 dark:text-emerald-400">
                {posPct}% Praise
              </span>
              <span className="text-rose-700 dark:text-rose-400">
                {100 - posPct}% Concerns
              </span>
            </div>
            <div className="mt-1 flex h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-stone-800">
              <div
                className="bg-emerald-600 dark:bg-emerald-500"
                style={{ width: `${posPct}%` }}
              />
              <div
                className="bg-rose-500 dark:bg-rose-400"
                style={{ width: `${100 - posPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top 2 Tags */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {profile.stats.topTags.slice(0, 2).map((tag) => (
            <span
              key={tag.label}
              className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
                tag.sentiment === "positive"
                  ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-300"
              }`}
            >
              {tag.label} ({tag.count})
            </span>
          ))}
          {profile.stats.topTags.length === 0 && (
            <span className="text-[11px] italic text-stone-400">
              Be the first to tag this chair
            </span>
          )}
        </div>

        {/* Action Row */}
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
          <button
            type="button"
            onClick={() =>
              toggleCompare({
                slug: profile.slug,
                title: profile.title,
                roleCategory: profile.roleCategory,
              })
            }
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
              comparing
                ? "bg-orange-100 text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300"
                : "text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-stone-800"
            }`}
          >
            {comparing ? (
              <>
                <Check className="h-3.5 w-3.5" /> Added
              </>
            ) : (
              <>
                <GitCompareArrows className="h-3.5 w-3.5" /> Compare
              </>
            )}
          </button>

          <Link
            href={`/profile/${profile.slug}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#171614] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#d9480f] dark:bg-[#f5f3ee] dark:text-[#171614] dark:hover:bg-[#d9480f] dark:hover:text-white"
          >
            Rate Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
