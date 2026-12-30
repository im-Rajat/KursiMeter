"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Sparkles, Zap } from "lucide-react";
import { ROLE_META, TAGS_BY_ROLE } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { EntityType, RoleCategory } from "@/lib/types";
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { TurnstileWidget, isTurnstileEnabled } from "./TurnstileWidget";

export interface QuickRateCandidate {
  slug: string;
  title: string;
  roleCategory: RoleCategory;
  entityType: EntityType;
  district: string;
  state: string;
  headline?: string;
  ratingCount: number;
}

interface QuickRateStripProps {
  candidates: QuickRateCandidate[];
  onRated?: (slug: string, newScore: number, updated: boolean) => void;
}

const SCORE_STEPS = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

export function QuickRateStrip({ candidates, onRated }: QuickRateStripProps) {
  const { showToast } = useApp();
  const [activeIdx, setActiveIdx] = useState(0);
  const [score, setScore] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [ratedSlugs, setRatedSlugs] = useState<Record<string, number>>({});
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const list = candidates.slice(0, 5);
  const current = list[activeIdx] ?? list[0];

  const roleTags = useMemo(() => {
    if (!current) return [];
    const all = TAGS_BY_ROLE[current.roleCategory] ?? [];
    // Show 2 positive + 2 critical tags for a balanced 1-tap choice
    const pos = all.filter((t) => t.sentiment === "positive").slice(0, 2);
    const crit = all.filter((t) => t.sentiment === "critical").slice(0, 2);
    return [...pos, ...crit];
  }, [current]);

  if (!current) return null;

  const alreadyRatedScore = ratedSlugs[current.slug];
  const scoreTone = getScoreTone(score);
  const ratedCount = Object.keys(ratedSlugs).length;

  function selectCandidate(idx: number) {
    setActiveIdx(idx);
    setScore(null);
    setTags([]);
    setError(null);
  }

  function toggleTag(label: string) {
    setTags((prev) =>
      prev.includes(label)
        ? prev.filter((t) => t !== label)
        : prev.length < 3
          ? [...prev, label]
          : prev
    );
  }

  async function handleSubmit() {
    if (score === null) {
      setError("Tap a score from 0.0 to 5.0 first.");
      return;
    }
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
          overallScore: score,
          criteriaScores: {},
          tags,
          reviewText: "",
          serviceContext: "Quick Rate",
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit rating. Please try again.");
        setResetSignal((s) => s + 1);
        return;
      }

      setRatedSlugs((prev) => ({ ...prev, [current.slug]: score }));
      showToast(
        data.updated
          ? `Updated your ${score.toFixed(1)}/5 score for ${current.title}.`
          : `Saved your ${score.toFixed(1)}/5 score for ${current.title}!`
      );
      onRated?.(current.slug, score, Boolean(data.updated));
      setResetSignal((s) => s + 1);
      setScore(null);
      setTags([]);

      // Auto-advance to the next unrated chair in the strip
      const nextIdx = list.findIndex(
        (c, i) => i > activeIdx && ratedSlugs[c.slug] === undefined
      );
      if (nextIdx >= 0) {
        setActiveIdx(nextIdx);
      } else {
        const firstUnrated = list.findIndex(
          (c) => c.slug !== current.slug && ratedSlugs[c.slug] === undefined
        );
        if (firstUnrated >= 0) setActiveIdx(firstUnrated);
      }
    } catch {
      setError("Network error while saving your rating.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border-2 border-[#171614] bg-white p-4 shadow-[4px_4px_0_#171614] sm:p-5 dark:border-stone-700 dark:bg-[#1a1b18] dark:shadow-[4px_4px_0_#d9480f]">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#d9480f] text-white">
            <Zap className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-lg font-bold leading-tight text-[#171614] dark:text-white">
              Quick-Rate Trending Chairs
            </h2>
            <p className="text-[11px] text-stone-500 dark:text-stone-400">
              Takes 10 seconds · 100% genuine citizen votes (1 active rating per chair per device)
            </p>
          </div>
        </div>
        {ratedCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {ratedCount}/{list.length} rated by you
          </span>
        )}
      </div>

      {/* Chair Selector Tabs */}
      <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
        {list.map((item, idx) => {
          const active = idx === activeIdx;
          const done = ratedSlugs[item.slug] !== undefined;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => selectCandidate(idx)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                active
                  ? "border-[#171614] bg-[#171614] text-white dark:border-[#d9480f] dark:bg-[#d9480f]"
                  : done
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
                    : "border-[#dfd8ca] bg-[#faf8f4] text-stone-700 hover:border-[#d9480f]/60 dark:border-stone-700 dark:bg-[#111210] dark:text-stone-200"
              }`}
            >
              {done && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
              <span className="max-w-[160px] truncate">{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Active Chair Quick-Rating Panel */}
      <div className="mt-3 rounded-xl border border-[#efe9de] bg-[#faf8f4] p-4 dark:border-stone-800 dark:bg-[#141512]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <AvatarBadge
              title={current.title}
              entityType={current.entityType}
              roleCategory={current.roleCategory}
              size="md"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
                  {ROLE_META[current.roleCategory]?.shortLabel ?? current.roleCategory}
                </span>
                <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                  {current.district}, {current.state}
                </span>
              </div>
              <Link
                href={`/profile/${current.slug}`}
                className="mt-0.5 block truncate font-display text-base font-bold text-[#171614] hover:text-[#d9480f] dark:text-white"
              >
                {current.title}
              </Link>
              {current.headline && (
                <p className="mt-0.5 line-clamp-1 text-[11px] italic text-stone-500 dark:text-stone-400">
                  In news: &ldquo;{current.headline}&rdquo;
                </p>
              )}
            </div>
          </div>

          <Link
            href={`/profile/${current.slug}`}
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#0f766e] hover:underline dark:text-teal-400"
          >
            Full Scorecard <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* 0.0 to 5.0 One-Tap Score Row */}
        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
            <span className="text-stone-600 dark:text-stone-300">
              {alreadyRatedScore !== undefined
                ? `You rated ${alreadyRatedScore.toFixed(1)}/5 — tap below to update`
                : "Rate public performance (0.0 to 5.0)"}
            </span>
            {score !== null && (
              <span className={`tabular-nums ${scoreTone.text}`}>
                {score.toFixed(1)} / 5.0 · {scoreTone.label}
              </span>
            )}
          </div>
          <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
            {SCORE_STEPS.map((val) => {
              const selected = score === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setScore(val);
                    setError(null);
                  }}
                  className={`rounded-lg border py-2 text-xs font-extrabold tabular-nums transition ${
                    selected
                      ? "border-[#171614] bg-[#171614] text-white shadow-xs dark:border-[#d9480f] dark:bg-[#d9480f]"
                      : "border-[#dfd8ca] bg-white text-[#171614] hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
                  }`}
                >
                  {val.toFixed(1)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Balanced Quick Tags + Submit */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {roleTags.map((t) => {
              const picked = tags.includes(t.label);
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => toggleTag(t.label)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    picked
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

          <button
            type="button"
            disabled={submitting || score === null}
            onClick={handleSubmit}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#d9480f] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#c2410c] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {submitting
              ? "Saving..."
              : alreadyRatedScore !== undefined
                ? "Update Score"
                : "Submit Rating"}
          </button>
        </div>

        {isTurnstileEnabled() && score !== null && (
          <div className="mt-2">
            <TurnstileWidget onVerify={setTurnstileToken} resetSignal={resetSignal} />
          </div>
        )}

        {error && (
          <p className="mt-2 text-xs font-semibold text-rose-700 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
