"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, Shield } from "lucide-react";
import {
  CRITERIA_BY_ROLE,
  MAX_REVIEW_LENGTH,
  MAX_TAGS_PER_RATING,
  RATING_STEPS,
  TAGS_BY_ROLE,
} from "@/lib/constants";
import type { ProfileDetail } from "@/lib/types";
import { useApp } from "./AppProvider";
import { isTurnstileEnabled, TurnstileWidget } from "./TurnstileWidget";

interface RatingSidebarProps {
  profile: ProfileDetail;
  onUpdated: (next: ProfileDetail) => void;
}

export function RatingSidebar({ profile, onUpdated }: RatingSidebarProps) {
  const { showToast } = useApp();
  const criteriaDefs = CRITERIA_BY_ROLE[profile.roleCategory] ?? [];
  const tagDefs = TAGS_BY_ROLE[profile.roleCategory] ?? [];

  const [overallScore, setOverallScore] = useState<number>(
    profile.myExistingRating?.overallScore ?? 3
  );
  // KEY FIX OVER JANRATE: sub-criteria start UNSET until user explicitly interacts!
  const [criteriaScores, setCriteriaScores] = useState<Record<string, number>>(
    profile.myExistingRating?.criteriaScores ?? {}
  );
  const [tags, setTags] = useState<string[]>(profile.myExistingRating?.tags ?? []);
  const [reviewText, setReviewText] = useState(
    profile.myExistingRating?.reviewText ?? ""
  );
  const [serviceContext, setServiceContext] = useState(
    profile.myExistingRating?.serviceContext ?? ""
  );
  const [tenureId, setTenureId] = useState(
    profile.myExistingRating?.tenureId ??
      profile.currentTenure?.id ??
      profile.tenures[0]?.id ??
      ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);
  const turnstileActive = isTurnstileEnabled();

  useEffect(() => {
    if (profile.myExistingRating) {
      setOverallScore(profile.myExistingRating.overallScore);
      setCriteriaScores(profile.myExistingRating.criteriaScores ?? {});
      setTags(profile.myExistingRating.tags ?? []);
      setReviewText(profile.myExistingRating.reviewText ?? "");
      setServiceContext(profile.myExistingRating.serviceContext ?? "");
    }
  }, [profile.myExistingRating]);

  function toggleTag(label: string) {
    setTags((prev) => {
      if (prev.includes(label)) return prev.filter((t) => t !== label);
      if (prev.length >= MAX_TAGS_PER_RATING) {
        showToast(`You can select up to ${MAX_TAGS_PER_RATING} tags.`);
        return prev;
      }
      return [...prev, label];
    });
  }

  function setCriterion(key: string, val: number) {
    setCriteriaScores((prev) => ({ ...prev, [key]: val }));
  }

  function clearCriterion(key: string) {
    setCriteriaScores((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (turnstileActive && !turnstileToken) {
      setError("Please complete the human verification check below.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setJustSaved(null);

    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: profile.slug,
          overallScore,
          criteriaScores,
          tags,
          reviewText,
          serviceContext,
          tenureId: tenureId || undefined,
          turnstileToken: turnstileToken || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit rating.");
        setTurnstileReset((n) => n + 1);
        return;
      }
      onUpdated(data.profile);
      setTurnstileReset((n) => n + 1);
      setJustSaved(
        data.updated
          ? "Your rating was updated!"
          : "Thanks! Your citizen rating is live."
      );
      showToast(data.updated ? "Rating updated!" : "Rating submitted!");
    } catch {
      setError("Network error - please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-md lg:sticky lg:top-20 dark:border-slate-800 dark:bg-[#111a2b]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
            {profile.myExistingRating ? "Update Your Rating" : "Rate This Chair"}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Strict <strong>0.0 to 5.0</strong> scale (0.5 steps). One rating per voter.
          </p>
        </div>
        <span className="rounded-xl bg-amber-50 px-2.5 py-1 text-lg font-extrabold tabular-nums text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
          {overallScore.toFixed(1)}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        {/* Tenure selector (when multiple tenures exist) */}
        {profile.tenures.length > 1 && (
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
              Which Tenure Did You Deal With?
            </label>
            <select
              value={tenureId}
              onChange={(e) => setTenureId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
            >
              {profile.tenures.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.termLabel} - {t.holderName}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Overall Score Slider + 11 Tappable Chips */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
            <span>Overall Score</span>
            <span className="text-[11px] font-medium text-slate-400">
              0.0 is a valid explicit score
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={5}
            step={0.5}
            value={overallScore}
            onChange={(e) => setOverallScore(Number(e.target.value))}
            className="km-slider mt-2.5 w-full bg-slate-200 dark:bg-slate-700"
          />
          <div className="mt-2.5 grid grid-cols-6 gap-1 sm:grid-cols-11 lg:grid-cols-6">
            {RATING_STEPS.map((val) => {
              const active = overallScore === val;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() => setOverallScore(val)}
                  className={`rounded-lg border py-1 text-[11px] font-bold tabular-nums transition ${
                    active
                      ? "border-amber-500 bg-amber-400 text-slate-950 shadow-xs"
                      : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  {val.toFixed(1)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Sub-Criteria - UNSET until touched (Zero Default-3.0 Bias!) */}
        <div className="space-y-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Optional Sub-Criteria
            </span>
            <span className="text-[10px] font-semibold text-teal-700 dark:text-teal-300">
              Unset until you rate
            </span>
          </div>
          {criteriaDefs.map((c) => {
            const val = criteriaScores[c.key];
            const isSet = typeof val === "number";
            return (
              <div key={c.key}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                    {c.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {isSet ? (
                      <>
                        <span className="font-bold tabular-nums text-amber-700 dark:text-amber-300">
                          {val.toFixed(1)}
                        </span>
                        <button
                          type="button"
                          onClick={() => clearCriterion(c.key)}
                          title="Reset to unset"
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      </>
                    ) : (
                      <span className="text-[10px] italic text-slate-400">Skip</span>
                    )}
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={5}
                  step={0.5}
                  value={isSet ? val : 2.5}
                  onChange={(e) => setCriterion(c.key, Number(e.target.value))}
                  onPointerDown={() => {
                    if (!isSet) setCriterion(c.key, 2.5);
                  }}
                  className={`km-slider mt-1 w-full ${
                    isSet
                      ? "bg-amber-200 dark:bg-amber-500/30"
                      : "bg-slate-200 opacity-55 dark:bg-slate-700"
                  }`}
                />
              </div>
            );
          })}
        </div>

        {/* Preset Civic Tags (max 3) */}
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200">
            <span>Quick Tags</span>
            <span className="text-[11px] font-semibold text-slate-400">
              {tags.length}/{MAX_TAGS_PER_RATING}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {tagDefs.map((tag) => {
              const selected = tags.includes(tag.label);
              return (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => toggleTag(tag.label)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    selected
                      ? tag.sentiment === "positive"
                        ? "border-emerald-500 bg-emerald-600 text-white"
                        : "border-rose-500 bg-rose-600 text-white"
                      : tag.sentiment === "positive"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:border-emerald-400 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "border-rose-200 bg-rose-50 text-rose-800 hover:border-rose-400 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                  }`}
                >
                  {tag.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Service Context + Experience Note */}
        <div>
          <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
            Service / Issue Topic (Optional)
          </label>
          <input
            maxLength={50}
            value={serviceContext}
            onChange={(e) => setServiceContext(e.target.value)}
            placeholder={
              profile.entityType === "office"
                ? "e.g., GST Refund, Domicile, Drainage"
                : "e.g., Local Roads, Grievance Desk"
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-amber-500 sm:text-xs dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label className="font-bold text-slate-700 dark:text-slate-200">
              Comment / Experience (Optional)
            </label>
            <span className="text-[11px] tabular-nums text-slate-400">
              {reviewText.length}/{MAX_REVIEW_LENGTH}
            </span>
          </div>
          <textarea
            rows={3}
            maxLength={MAX_REVIEW_LENGTH}
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            placeholder={
              profile.entityType === "office"
                ? "e.g., How fast was the service? What issue did you raise? Share factual experience only (no phone numbers, Aadhaar, or slurs)."
                : "e.g., How responsive was the office? What local work did you follow up on? Keep it factual (no phone numbers, Aadhaar, or slurs)."
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base leading-relaxed outline-none focus:border-amber-500 sm:text-xs dark:border-slate-700 dark:bg-slate-900"
          />
          <p className="mt-1 text-[10px] text-slate-400">
            Your comment appears publicly alongside your rating.
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
            {error}
          </div>
        )}

        {justSaved && (
          <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/10 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {justSaved}
          </div>
        )}

        <TurnstileWidget
          onVerify={(token) => setTurnstileToken(token)}
          resetSignal={turnstileReset}
        />

        <button
          type="submit"
          disabled={submitting || (turnstileActive && !turnstileToken)}
          className="w-full rounded-xl bg-[#0b1a2e] py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
        >
          {submitting
            ? "Saving..."
            : profile.myExistingRating
              ? "Update Rating"
              : "Submit Rating"}
        </button>

        <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-2.5 text-[10px] leading-relaxed text-slate-500 dark:bg-slate-900/60 dark:text-slate-400">
          <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />
          <span>
            Privacy-first voting: we store a <strong>salted anonymous hash</strong> (never
            raw IP). Cloudflare Turnstile activates automatically in production.
          </span>
        </div>
      </form>
    </div>
  );
}
