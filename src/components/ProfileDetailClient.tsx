"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  ChevronRight,
  ExternalLink,
  Flag,
  GitCompareArrows,
  HelpCircle,
  Landmark,
  Mail,
  MapPin,
  MessageSquareText,
  Scale,
  Share2,
  ShieldCheck,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { REPORT_REASONS, ROLE_META } from "@/lib/constants";
import { getScoreTone } from "@/lib/scoring";
import type { ProfileDetail, ReportReason, ReviewSortOption } from "@/lib/types";
import { useApp } from "./AppProvider";
import { RatingSidebar } from "./RatingSidebar";
import { ShareCardModal } from "./ShareCardModal";

export function ProfileDetailClient({ initialProfile }: { initialProfile: ProfileDetail }) {
  const [profile, setProfile] = useState<ProfileDetail>(initialProfile);
  const [reviewSort, setReviewSort] = useState<ReviewSortOption>("recent");
  const [tenureFilter, setTenureFilter] = useState<string>("all");
  const [reviewPage, setReviewPage] = useState(1);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportTargetId, setReportTargetId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<ReportReason>("spam");
  const [reportNotes, setReportNotes] = useState("");
  const [reportBusy, setReportBusy] = useState(false);

  const { isComparing, toggleCompare, openSuggest, showToast } = useApp();
  const role = ROLE_META[profile.roleCategory];
  const scoreTone = getScoreTone(profile.stats.bayesianScore);
  const comparing = isComparing(profile.slug);

  async function reloadProfile(opts: {
    sort?: ReviewSortOption;
    tenureId?: string;
    page?: number;
  }) {
    const nextSort = opts.sort ?? reviewSort;
    const nextTenure = opts.tenureId ?? tenureFilter;
    const nextPage = opts.page ?? 1;
    setReviewSort(nextSort);
    setTenureFilter(nextTenure);
    setReviewPage(nextPage);
    setLoadingReviews(true);
    try {
      const params = new URLSearchParams({
        reviewSort: nextSort,
        tenureId: nextTenure,
        page: String(nextPage),
        limit: "8",
      });
      const res = await fetch(`/api/profiles/${profile.slug}?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) setProfile(await res.json());
    } finally {
      setLoadingReviews(false);
    }
  }

  async function handleHelpful(ratingId: string) {
    const res = await fetch(`/api/ratings/${ratingId}/helpful`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setProfile((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) =>
        r.id === ratingId
          ? { ...r, helpfulCount: data.helpfulCount, isHelpfulByMe: data.isHelpful }
          : r
      ),
    }));
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportTargetId) return;
    setReportBusy(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ratingId: reportTargetId,
          reason: reportReason,
          notes: reportNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not submit report.");
        return;
      }
      showToast(
        data.autoHidden
          ? "Report saved — review auto-hidden pending moderation."
          : "Report saved for moderation review."
      );
      setReportTargetId(null);
      setReportNotes("");
      reloadProfile({ page: reviewPage });
    } finally {
      setReportBusy(false);
    }
  }

  const totalReviewPages = Math.max(1, Math.ceil(profile.totalPublishedReviews / 8));

  return (
    <div>
      {/* Profile Hero */}
      <section className="hero-grid px-4 pb-10 pt-8 text-white sm:px-6">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Directory
          </Link>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  {profile.entityType === "elected" ? (
                    <Landmark className="h-3 w-3" />
                  ) : (
                    <Building2 className="h-3 w-3" />
                  )}
                  {role.label}
                </span>
                {profile.currentTenure && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-200">
                    <CalendarClock className="h-3 w-3" />
                    {profile.currentTenure.termLabel}
                  </span>
                )}
                {profile.isDemo && (
                  <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-300">
                    Demo Data
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
                {profile.title}
              </h1>
              <p className="mt-1.5 text-sm text-slate-300">
                {profile.partyOrDept} · {profile.subtitle}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Report Card
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toggleCompare({
                      slug: profile.slug,
                      title: profile.title,
                      roleCategory: profile.roleCategory,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                >
                  {comparing ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-amber-300" /> Comparing
                    </>
                  ) : (
                    <>
                      <GitCompareArrows className="h-3.5 w-3.5" /> Compare
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    openSuggest({
                      requestType: "transfer_update",
                      title: profile.title,
                      state: profile.state,
                      district: profile.district,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  Report Transfer / Correction
                </button>
              </div>
            </div>

            {/* Dual Un-Merged Score Cards (Teal = Fact, Amber = Opinion) */}
            <div className="grid grid-cols-2 gap-3 sm:w-[390px]">
              {/* Axis 1: Official Record (Teal) */}
              <div className="rounded-2xl border border-teal-400/30 bg-teal-950/50 p-4 backdrop-blur-xs">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-teal-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Official Record
                </div>
                <div className="mt-2 text-2xl font-extrabold tabular-nums text-white">
                  {profile.officialRecord.percentile !== null
                    ? `Top ${Math.max(1, 100 - profile.officialRecord.percentile)}%`
                    : "Info Only"}
                </div>
                <div className="mt-1 text-[11px] leading-snug text-teal-200/80">
                  {profile.officialRecord.metricsUsedCount > 0
                    ? `${profile.officialRecord.metricsUsedCount} verified metrics`
                    : "Fact-based data"}
                </div>
              </div>

              {/* Axis 2: Citizen Rating (Amber) */}
              <div className="rounded-2xl border border-amber-400/30 bg-white/10 p-4 backdrop-blur-xs">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-amber-300">
                  <span>Citizen Score</span>
                  <span>{profile.stats.confidence}</span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold tabular-nums text-white">
                    {profile.stats.bayesianScore !== null
                      ? profile.stats.bayesianScore.toFixed(1)
                      : "—"}
                  </span>
                  <span className="text-xs font-semibold text-slate-300">/ 5.0</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-300">
                  <span>
                    Raw:{" "}
                    <strong className="text-white">
                      {profile.stats.rawAverage !== null
                        ? profile.stats.rawAverage.toFixed(1)
                        : "—"}
                    </strong>
                  </span>
                  <span>· {profile.stats.ratingCount} votes</span>
                </div>
                {profile.stats.trendDelta !== null && (
                  <div
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-bold ${
                      profile.stats.trendDelta >= 0 ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {profile.stats.trendDelta >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {profile.stats.trendDelta >= 0 ? "+" : ""}
                    {profile.stats.trendDelta.toFixed(1)} recent trend
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {/* Quick Metadata Bar */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 shadow-xs dark:border-slate-800 dark:bg-[#111a2b] dark:text-slate-300">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span>{profile.address || `${profile.district}, ${profile.state}`}</span>
          </div>
          {profile.pinCodes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-semibold text-slate-400">PIN:</span>
              {profile.pinCodes.map((pin) => (
                <Link
                  key={pin}
                  href={`/?q=${pin}`}
                  className="rounded-md bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 hover:bg-amber-100 hover:text-amber-900 dark:bg-slate-800 dark:text-slate-300"
                >
                  {pin}
                </Link>
              ))}
            </div>
          )}
          {profile.officialEmail && (
            <a
              href={`mailto:${profile.officialEmail}`}
              className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-amber-600 dark:text-slate-200"
            >
              <Mail className="h-3.5 w-3.5" />
              Official Email
            </a>
          )}
          {profile.officialPortalUrl && (
            <a
              href={profile.officialPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-teal-700 hover:underline dark:text-teal-300"
            >
              Official Portal <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {/* Two-Column Body */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Role Explainer ("What can this office actually do?") */}
            <section className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 dark:border-indigo-500/30 dark:bg-indigo-500/10">
              <div className="flex items-start gap-2.5">
                <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-300" />
                <div>
                  <h2 className="text-sm font-extrabold text-indigo-950 dark:text-indigo-200">
                    What can this chair actually do?
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-indigo-900/90 dark:text-indigo-100/85">
                    {profile.roleExplainer}
                  </p>
                </div>
              </div>
            </section>

            {/* Verified Official Record Axis (Never Merged with Opinion) */}
            <section className="rounded-2xl border border-teal-200/90 bg-white p-5 shadow-xs dark:border-teal-500/30 dark:bg-[#111a2b]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-teal-700 dark:text-teal-300">
                    <ShieldCheck className="h-4 w-4" />
                    Official Record (Separate From Citizen Opinion)
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {profile.officialRecord.summaryNote}
                  </p>
                </div>
                <span className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                  {profile.officialRecord.cohortLabel}
                </span>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {profile.officialRecord.fields.map((f) => (
                  <div
                    key={f.label}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {f.label}
                    </div>
                    <div
                      className={`mt-1 text-sm font-extrabold ${
                        f.exempt || f.notPublished
                          ? "text-slate-400 italic"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {f.value}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      Source:{" "}
                      {f.sourceUrl ? (
                        <a
                          href={f.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-teal-600"
                        >
                          {f.sourceName}
                        </a>
                      ) : (
                        f.sourceName
                      )}{" "}
                      · as of {f.asOf}
                    </div>
                  </div>
                ))}
              </div>

              {typeof profile.officialRecord.declaredCasesCount === "number" &&
                profile.officialRecord.declaredCasesCount > 0 && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <Scale className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <div>
                      <strong>
                        {profile.officialRecord.declaredCasesCount} declared pending{" "}
                        {profile.officialRecord.declaredCasesCount === 1 ? "case" : "cases"}
                      </strong>{" "}
                      — {profile.officialRecord.declaredCasesNote}
                    </div>
                  </div>
                )}
            </section>

            {/* Rating Breakdown (0★–5★ Histogram) + Sub-Criteria */}
            <section className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-2 dark:border-slate-800 dark:bg-[#111a2b]">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Citizen Score Distribution (0★–5★)
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Confidence: <strong>{profile.stats.confidence}</strong> ({profile.stats.ratingCount}{" "}
                  ratings) · Bayesian avg:{" "}
                  <strong className={scoreTone.text}>
                    {profile.stats.bayesianScore !== null
                      ? profile.stats.bayesianScore.toFixed(1)
                      : "—"}
                  </strong>
                </p>
                <div className="mt-4 space-y-2">
                  {profile.stats.histogram.map((bucket) => (
                    <div key={bucket.score} className="flex items-center gap-2 text-xs">
                      <span className="w-7 font-bold tabular-nums text-slate-700 dark:text-slate-300">
                        {bucket.score}★
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            bucket.score >= 4
                              ? "bg-emerald-500"
                              : bucket.score >= 3
                                ? "bg-teal-500"
                                : bucket.score >= 2
                                  ? "bg-amber-500"
                                  : "bg-rose-500"
                          }`}
                          style={{ width: `${bucket.percent}%` }}
                        />
                      </div>
                      <span className="w-16 text-right text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                        {bucket.count} ({bucket.percent}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Sub-Criteria Breakdown
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Only counts votes where citizens actively scored each criterion (no default bias).
                </p>
                <div className="mt-4 space-y-3">
                  {profile.stats.criteriaAverages.map((c) => (
                    <div key={c.key}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {c.label}
                        </span>
                        <span className="font-bold tabular-nums text-slate-800 dark:text-white">
                          {c.average !== null ? `${c.average.toFixed(1)} / 5` : "No votes"}{" "}
                          <span className="font-normal text-slate-400">({c.count})</span>
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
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
              </div>
            </section>

            {/* Escalation Chain (when available) */}
            {profile.escalationChain && profile.escalationChain.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Escalation Chain (If Work Stalls)
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {profile.escalationChain.map((step, i) => (
                    <React.Fragment key={step}>
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                        {i + 1}. {step}
                      </span>
                      {i < profile.escalationChain!.length - 1 && (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </section>
            )}

            {/* Official Right-of-Reply Box */}
            {profile.officialReply && (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-emerald-900 dark:text-emerald-200">
                    Official Clarification · {profile.officialReply.authorTitle}
                  </span>
                  <span className="rounded-full bg-emerald-200/70 px-2 py-0.5 text-[10px] font-bold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
                    {profile.officialReply.verifiedChannel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                  {profile.officialReply.message}
                </p>
              </section>
            )}

            {/* Most-Voted Civic Tags */}
            {profile.stats.topTags.length > 0 && (
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Most-Voted Citizen Tags
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {profile.stats.topTags.map((tag) => (
                    <span
                      key={tag.label}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                        tag.sentiment === "positive"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                      }`}
                    >
                      {tag.label} ({tag.count})
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* Reviews List */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <MessageSquareText className="h-4 w-4 text-amber-500" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Citizen Feedback ({profile.totalPublishedReviews})
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {profile.tenures.length > 1 && (
                    <select
                      value={tenureFilter}
                      onChange={(e) => reloadProfile({ tenureId: e.target.value, page: 1 })}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                    >
                      <option value="all">All Tenures</option>
                      {profile.tenures.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.termLabel}
                        </option>
                      ))}
                    </select>
                  )}
                  <select
                    value={reviewSort}
                    onChange={(e) =>
                      reloadProfile({ sort: e.target.value as ReviewSortOption, page: 1 })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="recent">Most Recent</option>
                    <option value="helpful">Most Helpful</option>
                    <option value="highest">Highest Score</option>
                    <option value="lowest">Lowest Score</option>
                  </select>
                </div>
              </div>

              <div
                className={`mt-4 space-y-3 transition-opacity ${
                  loadingReviews ? "opacity-50" : "opacity-100"
                }`}
              >
                {profile.reviews.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No feedback yet for this filter. Share your factual experience on the right.
                  </p>
                ) : (
                  profile.reviews.map((rev) => {
                    const tone = getScoreTone(rev.overallScore);
                    return (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-lg border px-2 py-0.5 text-xs font-extrabold tabular-nums ${tone.bg} ${tone.border} ${tone.text}`}
                            >
                              {rev.overallScore.toFixed(1)} / 5
                            </span>
                            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {rev.tenureLabel}
                            </span>
                            {rev.serviceContext && (
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                · {rev.serviceContext}
                              </span>
                            )}
                            {rev.isMine && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                                Your rating
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-400">
                            {rev.isUpdated ? "Updated · " : ""}
                            {new Date(rev.updatedAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>

                        {rev.tags.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {rev.tags.map((t) => (
                              <span
                                key={t}
                                className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {rev.reviewText && (
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                            {rev.reviewText}
                          </p>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 text-[11px] dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleHelpful(rev.id)}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                              rev.isHelpfulByMe
                                ? "bg-teal-100 text-teal-900 dark:bg-teal-500/20 dark:text-teal-300"
                                : "text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800"
                            }`}
                          >
                            <ThumbsUp className="h-3 w-3" />
                            Helpful ({rev.helpfulCount})
                          </button>
                          <button
                            type="button"
                            disabled={rev.hasReportedByMe}
                            onClick={() => setReportTargetId(rev.id)}
                            className="inline-flex items-center gap-1 rounded-full px-2 py-1 font-semibold text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-500/10"
                          >
                            <Flag className="h-3 w-3" />
                            {rev.hasReportedByMe ? "Reported" : "Report"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {totalReviewPages > 1 && (
                <div className="mt-4 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={reviewPage <= 1}
                    onClick={() => reloadProfile({ page: reviewPage - 1 })}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold disabled:opacity-40 dark:border-slate-700"
                  >
                    Prev
                  </button>
                  <span className="text-xs text-slate-500">
                    Page {reviewPage} of {totalReviewPages}
                  </span>
                  <button
                    type="button"
                    disabled={reviewPage >= totalReviewPages}
                    onClick={() => reloadProfile({ page: reviewPage + 1 })}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-bold disabled:opacity-40 dark:border-slate-700"
                  >
                    Next
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Sticky Right Rating Sidebar */}
          <div>
            <RatingSidebar profile={profile} onUpdated={(next) => setProfile(next)} />
          </div>
        </div>
      </div>

      {/* Share Report Card Modal */}
      <ShareCardModal
        profile={profile}
        open={shareOpen}
        onClose={() => setShareOpen(false)}
      />

      {/* Report Modal */}
      {reportTargetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-[#111a2b]">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
              <h3 className="text-base font-extrabold">Flag This Review</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              3+ independent citizen reports automatically hide a review pending moderation.
            </p>
            <form onSubmit={submitReport} className="mt-4 space-y-3 text-xs">
              <select
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value as ReportReason)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                maxLength={300}
                value={reportNotes}
                onChange={(e) => setReportNotes(e.target.value)}
                placeholder="Optional details for moderator..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReportTargetId(null)}
                  className="rounded-full border border-slate-300 px-4 py-1.5 font-bold dark:border-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportBusy}
                  className="rounded-full bg-rose-600 px-4 py-1.5 font-bold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {reportBusy ? "Sending..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
