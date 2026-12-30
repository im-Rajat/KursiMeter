"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { ROLE_META, TAGS_BY_ROLE } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { EntityType, RoleCategory } from "@/lib/types";
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { MeterGauge } from "./MeterGauge";
import { TurnstileWidget, isTurnstileEnabled } from "./TurnstileWidget";

export interface SpotlightItem {
  slug: string;
  title: string;
  roleCategory: RoleCategory;
  entityType: EntityType;
  district: string;
  state: string;
  headline?: string;
  newsUrl?: string;
  bayesianScore: number | null;
  ratingCount: number;
  tags: Array<{ label: string; sentiment: "positive" | "critical"; count: number }>;
}

interface HeroSpotlightCardProps {
  items: SpotlightItem[];
  onRated?: (slug: string, newScore: number, updated: boolean) => void;
}

const SCORE_STEPS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export function HeroSpotlightCard({ items, onRated }: HeroSpotlightCardProps) {
  const { showToast, dict } = useApp();
  const [idx, setIdx] = useState(0);
  const [pickedScore, setPickedScore] = useState<number | null>(null);
  const [pickedTags, setPickedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [ratedSlugs, setRatedSlugs] = useState<Record<string, number>>({});
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const list = useMemo(() => {
    const seen = new Set<string>();
    return items.filter((item) => {
      const key = item.title.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [items]);

  const current = list[idx] ?? list[0];

  const quickTags = useMemo(() => {
    if (!current) return [];
    const all = TAGS_BY_ROLE[current.roleCategory] ?? [];
    return [
      ...all.filter((t) => t.sentiment === "positive").slice(0, 2),
      ...all.filter((t) => t.sentiment === "critical").slice(0, 2),
    ];
  }, [current]);

  if (!current) return null;

  const alreadyRated = ratedSlugs[current.slug];
  const displayScore = pickedScore ?? current.bayesianScore;
  const tone = getScoreTone(pickedScore);

  function goTo(nextIdx: number) {
    setIdx((nextIdx + list.length) % list.length);
    setPickedScore(null);
    setPickedTags([]);
    setError(null);
  }

  function toggleTag(label: string) {
    setPickedTags((prev) =>
      prev.includes(label)
        ? prev.filter((t) => t !== label)
        : prev.length < 3
          ? [...prev, label]
          : prev
    );
  }

  async function handleSubmit() {
    if (pickedScore === null) return;
    if (isTurnstileEnabled() && !turnstileToken) {
      setError("Please complete the quick human check below.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: current.slug,
          overallScore: pickedScore,
          criteriaScores: {},
          tags: pickedTags,
          reviewText: "",
          serviceContext: "Hero Quick Rate",
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save rating. Please retry.");
        setResetSignal((s) => s + 1);
        return;
      }

      setRatedSlugs((prev) => ({ ...prev, [current.slug]: pickedScore }));
      showToast(
        data.updated
          ? `Updated your ${pickedScore.toFixed(1)}/5 score for ${current.title}.`
          : `Saved your ${pickedScore.toFixed(1)}/5 score for ${current.title}!`
      );
      onRated?.(current.slug, pickedScore, Boolean(data.updated));
      setResetSignal((s) => s + 1);
      setPickedScore(null);
      setPickedTags([]);

      // Advance smoothly to next unrated chair in the spotlight
      const nextUnrated = list.findIndex(
        (c, i) => i !== idx && ratedSlugs[c.slug] === undefined
      );
      if (nextUnrated >= 0) {
        setIdx(nextUnrated);
      }
    } catch {
      setError("Network error while saving your rating.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full min-w-0 max-w-full overflow-hidden rounded-3xl border-2 border-[#171614] bg-white p-4 shadow-[6px_6px_0_#171614] sm:p-5 dark:border-stone-700 dark:bg-[#1a1b18] dark:shadow-[6px_6px_0_#d9480f]">
      {/* Top Bar: Label + Arrows */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-[#d9480f]">
          <span className="h-2 w-2 rounded-full bg-[#d9480f]" />
          {current.headline ? "In the News" : "Spotlight Chair"} · {idx + 1}/{list.length}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous chair"
            onClick={() => goTo(idx - 1)}
            className="flex h-6 w-6 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next chair"
            onClick={() => goTo(idx + 1)}
            className="flex h-6 w-6 items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Side-by-Side Identity + Dial Row */}
      <div className="mt-3 flex items-center justify-between gap-3">
        <Link
          href={`/profile/${current.slug}`}
          className="group flex min-w-0 items-center gap-3 outline-none"
        >
          <AvatarBadge
            title={current.title}
            entityType={current.entityType}
            roleCategory={current.roleCategory}
            size="md"
          />
          <div className="min-w-0">
            <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold uppercase text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
              {ROLE_META[current.roleCategory].shortLabel}
            </span>
            <h2 className="mt-0.5 truncate font-display text-lg font-bold leading-tight text-[#171614] transition-colors group-hover:text-[#d9480f] group-hover:underline decoration-[#d9480f]/50 underline-offset-2 dark:text-white dark:group-hover:text-orange-400">
              {current.title}
            </h2>
            <p className="truncate text-[11px] text-stone-500 dark:text-stone-400">
              {current.district}, {current.state}
            </p>
          </div>
        </Link>

        <div className="shrink-0">
          <MeterGauge score={displayScore} size="sm" />
        </div>
      </div>

      {current.headline && (
        <a
          href={current.newsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 line-clamp-2 block rounded-lg border border-[#ece6db] bg-[#faf8f4] px-2.5 py-1.5 text-[11px] leading-snug text-stone-700 hover:border-[#d9480f]/50 hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#111210] dark:text-stone-300"
        >
          &ldquo;{current.headline.replace(/^["'\u201c\u201d]+|["'\u201c\u201d]+$/g, "")}&rdquo;
        </a>
      )}

      {/* Compact Integrated Quick-Rate + Always-Visible Tags */}
      <div className="mt-3 min-w-0 max-w-full overflow-hidden rounded-xl border border-[#efe9de] bg-[#faf8f4] p-3 dark:border-stone-800 dark:bg-[#141512]">
        <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
          <span className="text-stone-500 dark:text-stone-400">
            {alreadyRated !== undefined ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="h-3 w-3" /> Rated {alreadyRated.toFixed(1)}/5 · Tap to update
              </span>
            ) : (
              "Quick-rate (0.0 to 5.0)"
            )}
          </span>
          {pickedScore !== null && (
            <span className={`tabular-nums ${tone.text}`}>
              {pickedScore.toFixed(1)} · {tone.label}
            </span>
          )}
        </div>

        <div className="flex w-full min-w-0 max-w-full snap-x snap-mandatory gap-1.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-11 sm:gap-1 sm:overflow-visible sm:pb-0">
          {SCORE_STEPS.map((val) => {
            const active = pickedScore === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => {
                  setPickedScore(val);
                  setError(null);
                }}
                className={`min-w-[42px] shrink-0 snap-center rounded-lg border py-2 text-xs font-extrabold tabular-nums transition sm:min-w-0 sm:rounded-md sm:py-1 sm:text-[11px] ${
                  active
                    ? "border-[#171614] bg-[#171614] text-white dark:border-[#d9480f] dark:bg-[#d9480f]"
                    : "border-[#dfd8ca] bg-white text-[#171614] hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
                }`}
              >
                {val % 1 === 0 ? `${val}` : val.toFixed(1)}
              </button>
            );
          })}
        </div>

        {/* Quick Tags (always visible!) */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {quickTags.map((t) => {
            const on = pickedTags.includes(t.label);
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => toggleTag(t.label)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition ${
                  on
                    ? t.sentiment === "positive"
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-rose-600 bg-rose-600 text-white"
                    : "border-[#dfd8ca] bg-white text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-300"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {isTurnstileEnabled() && pickedScore !== null && (
          <div className="mt-2">
            <TurnstileWidget onVerify={setTurnstileToken} resetSignal={resetSignal} />
          </div>
        )}

        <button
          type="button"
          disabled={submitting || pickedScore === null}
          onClick={handleSubmit}
          className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#d9480f] py-2 text-xs font-extrabold text-white transition hover:bg-[#c2410c] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          {submitting
            ? "Saving..."
            : pickedScore === null
              ? "Pick a score above to submit"
              : alreadyRated !== undefined
                ? dict.quickRate.update
                : dict.quickRate.submit}
        </button>

        {error && (
          <p className="mt-1.5 text-[11px] font-semibold text-rose-700 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>

      {/* Subtle Full Scorecard link + Chair Dot Selector */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {list.map((item, i) => (
            <button
              key={item.slug}
              type="button"
              aria-label={`View ${item.title}`}
              onClick={() => goTo(i)}
              className={`h-2 rounded-full transition-all ${
                i === idx
                  ? "w-5 bg-[#d9480f]"
                  : ratedSlugs[item.slug] !== undefined
                    ? "w-2 bg-emerald-500"
                    : "w-2 bg-stone-300 hover:bg-stone-400 dark:bg-stone-600"
              }`}
            />
          ))}
        </div>

        <Link
          href={`/profile/${current.slug}`}
          className="inline-flex items-center gap-1 text-xs font-extrabold text-[#171614] hover:text-[#d9480f] dark:text-stone-200"
        >
          {dict.quickRate.fullScorecard}
          {current.ratingCount > 0 ? ` (${current.ratingCount})` : ""}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
