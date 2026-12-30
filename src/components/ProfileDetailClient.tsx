"use client";

import React, { useEffect, useState } from "react";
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
import { nativeShareOrCopy } from "@/lib/share";
import type { ProfileDetail, ReportReason, ReviewSortOption } from "@/lib/types";
import { useApp } from "./AppProvider";
import { AvatarBadge } from "./AvatarBadge";
import { MeterGauge } from "./MeterGauge";
import { RatingSidebar } from "./RatingSidebar";
import { ShareCardModal } from "./ShareCardModal";
import { VerifiedReplyBox } from "./VerifiedReplyBox";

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

  // On-demand lazy-loaded extras (0 MB stored in Supabase!)
  const [extras, setExtras] = useState<{
    bio: string | null;
    photoUrl: string | null;
    photoLicense: string | null;
    termsServed?: number | null;
    previousPositions?: string[];
    allEmails?: string[];
    wikidataUrl?: string | null;
    ministerInfo?: {
      scope: string;
      rank: string;
      portfolios: string[];
      sourceUrl?: string;
    } | null;
    districtPortal?: {
      url?: string;
      phone?: string;
      whosWhoUrl?: string;
      contactUrl?: string;
    } | null;
    news?: Array<{ headline: string; url: string; pubDate: string }>;
    cagReports: Array<{
      report_no?: string;
      year?: number;
      title: string;
      source_url?: string;
      as_of?: string;
    }>;
    caseDetail: {
      declared_total?: number;
      charges?: Array<{
        count?: number;
        law?: string;
        section?: string;
        description?: string;
      }>;
      cases?: Array<{
        status_label?: string;
        court?: string;
        fir_no?: string;
        case_no?: string;
        law?: string;
        sections?: string;
        other_sections?: string;
        charges_framed?: string;
        appeal_filed?: string;
      }>;
      source_url?: string;
      source_name?: string;
      as_of?: string;
    } | null;
  } | null>(null);
  const [casesOpen, setCasesOpen] = useState(false);
  const [casesLoading, setCasesLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/profiles/${encodeURIComponent(profile.slug)}/extra`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setExtras(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [profile.slug]);

  async function loadCasesOnDemand() {
    if (casesOpen) {
      setCasesOpen(false);
      return;
    }
    setCasesOpen(true);
    if (extras?.caseDetail) return;
    setCasesLoading(true);
    try {
      const res = await fetch(
        `/api/profiles/${encodeURIComponent(profile.slug)}/extra?cases=1`
      );
      if (res.ok) {
        const data = await res.json();
        setExtras(data);
      }
    } finally {
      setCasesLoading(false);
    }
  }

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
          ? "Report saved - review auto-hidden pending moderation."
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
      {/* Warm Editorial Profile Hero */}
      <section className="hero-grid border-b border-[#e4ddd1] px-4 pb-8 pt-7 sm:px-6 dark:border-[#2a2b26]">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-[#d9480f] dark:text-stone-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Explore
          </Link>

          <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
                  {profile.entityType === "elected" ? (
                    <Landmark className="h-3 w-3" />
                  ) : (
                    <Building2 className="h-3 w-3" />
                  )}
                  {role.label}
                </span>
                {profile.currentTenure && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 ring-1 ring-[#e4ddd1] dark:bg-stone-800 dark:text-stone-200 dark:ring-stone-700">
                    <CalendarClock className="h-3 w-3" />
                    {profile.currentTenure.termLabel}
                  </span>
                )}
                {profile.isDemo && (
                  <span className="rounded-md bg-stone-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-stone-700 dark:bg-stone-700 dark:text-stone-200">
                    Demo Data
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-4">
                <AvatarBadge
                  title={profile.title}
                  entityType={profile.entityType}
                  roleCategory={profile.roleCategory}
                  photoUrl={extras?.photoUrl}
                  size="lg"
                />
                <div className="min-w-0">
                  <h1 className="font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-[#f5f3ee]">
                    {profile.title}
                  </h1>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
                    {profile.partyOrDept} · {profile.subtitle}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#d9480f] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#c2410c]"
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#171614] bg-white px-4 py-2 text-xs font-bold text-[#171614] hover:bg-stone-50 dark:border-stone-600 dark:bg-[#1a1b18] dark:text-white"
                >
                  {comparing ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#d9480f]" /> Comparing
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#dcd4c6] bg-white/70 px-3.5 py-2 text-xs font-semibold text-stone-600 hover:border-stone-400 dark:border-stone-700 dark:bg-transparent dark:text-stone-300"
                >
                  Report Transfer / Correction
                </button>
              </div>
            </div>

            {/* Dual Un-Merged Score Panel with Signature MeterGauge */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:w-[430px]">
              {/* Citizen Meter Card */}
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#171614] bg-white p-4 shadow-[5px_5px_0_#171614] dark:border-stone-600 dark:bg-[#1a1b18] dark:shadow-[5px_5px_0_#d9480f]">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-stone-400">
                  Citizen Meter ({profile.stats.confidence})
                </span>
                <div className="mt-1">
                  <MeterGauge score={profile.stats.bayesianScore} size="md" />
                </div>
                <div className="mt-1.5 text-[11px] font-semibold text-stone-500 dark:text-stone-400">
                  Raw:{" "}
                  <strong className="text-[#171614] dark:text-white">
                    {profile.stats.rawAverage !== null
                      ? profile.stats.rawAverage.toFixed(1)
                      : "--"}
                  </strong>{" "}
                  · {profile.stats.ratingCount}{" "}
                  {profile.stats.ratingCount === 1 ? "vote" : "votes"}
                </div>
                {profile.stats.trendDelta !== null && (
                  <div
                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-bold ${
                      profile.stats.trendDelta >= 0
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-rose-700 dark:text-rose-400"
                    }`}
                  >
                    {profile.stats.trendDelta >= 0 ? (
                      <TrendingUp className="h-3 w-3" />
                    ) : (
                      <TrendingDown className="h-3 w-3" />
                    )}
                    {profile.stats.trendDelta >= 0 ? "+" : ""}
                    {profile.stats.trendDelta.toFixed(1)} recent
                  </div>
                )}
              </div>

              {/* Official Record Card (Teal/Forest) */}
              <div className="flex flex-col justify-center rounded-2xl border border-teal-300 bg-teal-50/80 p-4 dark:border-teal-500/40 dark:bg-teal-950/30">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-teal-800 dark:text-teal-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Official Record
                </div>
                <div className="mt-2 font-display text-3xl font-bold text-teal-950 dark:text-teal-100">
                  {profile.officialRecord.percentile !== null
                    ? `Top ${Math.max(1, 100 - profile.officialRecord.percentile)}%`
                    : "Info Only"}
                </div>
                <div className="mt-1 text-[11px] leading-snug text-teal-800/80 dark:text-teal-200/80">
                  {profile.officialRecord.metricsUsedCount > 0
                    ? `${profile.officialRecord.metricsUsedCount} verified metrics · never merged with citizen score`
                    : "Fact-based office record kept separate from opinion"}
                </div>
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
          {profile.entityType === "office" && (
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
              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#c2410c] hover:bg-orange-100 dark:border-orange-700/60 dark:bg-orange-950/30 dark:text-orange-300"
            >
              <CalendarClock className="h-3 w-3" />
              Update Current Officer / Transfer
            </button>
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

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-teal-100 pt-3.5 text-[11px] dark:border-teal-500/20">
                <span className="font-extrabold uppercase tracking-wider text-teal-800/80 dark:text-teal-300/80">
                  Public Benchmarks:
                </span>
                {profile.entityType === "elected" ? (
                  <>
                    <a
                      href={
                        profile.roleCategory === "MP"
                          ? "https://prsindia.org/mptrack"
                          : "https://prsindia.org/mlatrack"
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      PRS India <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    <a
                      href="https://www.myneta.info/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      ADR / MyNeta <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    <a
                      href="https://www.lokniti.org/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      CSDS–Lokniti <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    <a
                      href="https://www.indiatoday.in/mood-of-the-nation"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      Mood of the Nation <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                  </>
                ) : (
                  <>
                    <a
                      href="https://pgportal.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      CPGRAMS <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    <a
                      href="https://cag.gov.in/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                    >
                      CAG Audit Reports <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    {profile.roleCategory === "GST" && (
                      <a
                        href="https://selfservice.gstsystem.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50/70 px-2 py-0.5 font-semibold text-teal-900 hover:border-teal-500 dark:border-teal-700/50 dark:bg-teal-950/40 dark:text-teal-200"
                      >
                        GST Grievance Portal <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </>
                )}
                <span className="text-[10px] text-slate-400">
                  Independent references - never merged into Citizen Meter.
                </span>
              </div>

              {typeof profile.officialRecord.declaredCasesCount === "number" &&
                profile.officialRecord.declaredCasesCount > 0 && (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      <div className="flex items-start gap-2">
                        <Scale className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                        <div>
                          <strong>
                            {profile.officialRecord.declaredCasesCount} declared pending{" "}
                            {profile.officialRecord.declaredCasesCount === 1 ? "case" : "cases"}
                          </strong>{" "}- {profile.officialRecord.declaredCasesNote}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={loadCasesOnDemand}
                        className="shrink-0 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-bold text-[#171614] hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-600 dark:bg-[#1a1b18] dark:text-white"
                      >
                        {casesOpen ? "Hide case details" : "See case-by-case detail"}
                      </button>
                    </div>

                    {casesOpen && (
                      <div className="rounded-xl border border-stone-200 bg-[#faf8f4] p-4 text-xs dark:border-stone-700 dark:bg-[#141512]">
                        {casesLoading ? (
                          <p className="text-stone-500">Loading affidavit case details…</p>
                        ) : !extras?.caseDetail ? (
                          <p className="text-stone-500">
                            Detailed case rows are not available for this profile yet.
                          </p>
                        ) : (
                          <div className="space-y-4">
                            {extras.caseDetail.charges && extras.caseDetail.charges.length > 0 && (
                              <div>
                                <div className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                                  Charges Declared, By Law Section
                                </div>
                                <div className="space-y-1.5">
                                  {extras.caseDetail.charges.slice(0, 8).map((ch, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 ring-1 ring-stone-200/70 dark:bg-[#1a1b18] dark:ring-stone-800"
                                    >
                                      <span className="text-stone-700 dark:text-stone-200">
                                        <strong className="mr-1.5 text-[#d9480f]">
                                          {ch.count ?? 1}×
                                        </strong>
                                        {ch.description}
                                      </span>
                                      <span className="shrink-0 font-mono text-[10px] font-bold text-stone-500">
                                        {ch.law} {ch.section}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {extras.caseDetail.cases && extras.caseDetail.cases.length > 0 && (
                              <div className="space-y-2.5">
                                <div className="text-[10px] font-extrabold uppercase tracking-wider text-stone-400">
                                  Case-by-Case Detail (Pending ≠ Conviction)
                                </div>
                                {extras.caseDetail.cases.slice(0, 10).map((cs, i) => (
                                  <div
                                    key={i}
                                    className="rounded-xl bg-white p-3 ring-1 ring-stone-200 dark:bg-[#1a1b18] dark:ring-stone-800"
                                  >
                                    <div className="mb-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300">
                                      {cs.status_label || "Pending"}
                                    </div>
                                    <dl className="grid gap-1 text-[11px] sm:grid-cols-2">
                                      {cs.court && (
                                        <div>
                                          <dt className="text-stone-400">Court</dt>
                                          <dd className="font-medium text-stone-800 dark:text-stone-200">
                                            {cs.court}
                                          </dd>
                                        </div>
                                      )}
                                      {cs.fir_no && (
                                        <div>
                                          <dt className="text-stone-400">FIR No.</dt>
                                          <dd className="font-medium text-stone-800 dark:text-stone-200">
                                            {cs.fir_no}
                                          </dd>
                                        </div>
                                      )}
                                      {cs.case_no && (
                                        <div>
                                          <dt className="text-stone-400">Case No.</dt>
                                          <dd className="font-medium text-stone-800 dark:text-stone-200">
                                            {cs.case_no}
                                          </dd>
                                        </div>
                                      )}
                                      {cs.sections && (
                                        <div>
                                          <dt className="text-stone-400">Sections</dt>
                                          <dd className="font-mono font-bold text-stone-800 dark:text-stone-200">
                                            {cs.law} {cs.sections}
                                          </dd>
                                        </div>
                                      )}
                                      {cs.charges_framed && (
                                        <div>
                                          <dt className="text-stone-400">Charges Framed</dt>
                                          <dd className="font-medium text-stone-800 dark:text-stone-200">
                                            {cs.charges_framed}
                                          </dd>
                                        </div>
                                      )}
                                      {cs.appeal_filed && (
                                        <div>
                                          <dt className="text-stone-400">Appeal Filed</dt>
                                          <dd className="font-medium text-stone-800 dark:text-stone-200">
                                            {cs.appeal_filed}
                                          </dd>
                                        </div>
                                      )}
                                    </dl>
                                  </div>
                                ))}
                              </div>
                            )}

                            {extras.caseDetail.source_url && (
                              <a
                                href={extras.caseDetail.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-700 underline dark:text-teal-300"
                              >
                                Source: {extras.caseDetail.source_name || "Affidavit"}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
            </section>

            {/* Lazy-Loaded About Bio + Minister Portfolios + Career + Contacts */}
            {extras &&
              (extras.bio ||
                extras.ministerInfo ||
                (extras.previousPositions?.length ?? 0) > 0 ||
                (extras.allEmails?.length ?? 0) > 1 ||
                extras.districtPortal?.phone) && (
              <section className="space-y-4 rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]">
                {extras?.bio && (
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#171614] dark:text-white">
                      About
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                      {extras.bio}
                    </p>
                  </div>
                )}

                {extras?.ministerInfo && extras.ministerInfo.portfolios.length > 0 && (
                  <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-500/30 dark:bg-orange-500/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#c2410c] dark:text-orange-300">
                        {extras.ministerInfo.rank} · {extras.ministerInfo.scope}
                      </span>
                      {extras.ministerInfo.sourceUrl && (
                        <a
                          href={extras.ministerInfo.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-[#d9480f] underline"
                        >
                          Source <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {extras.ministerInfo.portfolios.map((pf) => (
                        <span
                          key={pf}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 ring-1 ring-orange-200 dark:bg-[#1a1b18] dark:text-stone-100 dark:ring-orange-700/50"
                        >
                          {pf}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(extras?.termsServed || (extras?.previousPositions?.length ?? 0) > 0) && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      Terms &amp; Career Record
                      {extras.termsServed ? ` · ${extras.termsServed} term(s)` : ""}
                    </div>
                    {(extras.previousPositions?.length ?? 0) > 0 && (
                      <ul className="list-disc space-y-1 pl-5 text-xs text-stone-600 dark:text-stone-300">
                        {extras.previousPositions!.map((pos, i) => (
                          <li key={i}>{pos}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {((extras?.allEmails?.length ?? 0) > 0 ||
                  extras?.districtPortal?.phone ||
                  extras?.districtPortal?.whosWhoUrl ||
                  extras?.wikidataUrl) && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3 text-[11px] dark:border-stone-800">
                    {(extras.allEmails ?? []).map((email) => (
                      <a
                        key={email}
                        href={`mailto:${email}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#faf8f4] px-2.5 py-1 font-semibold text-stone-700 ring-1 ring-stone-200 hover:text-[#d9480f] dark:bg-[#111210] dark:text-stone-200 dark:ring-stone-700"
                      >
                        <Mail className="h-3 w-3" /> {email}
                      </a>
                    ))}
                    {extras.districtPortal?.phone && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#faf8f4] px-2.5 py-1 font-semibold text-stone-700 ring-1 ring-stone-200 dark:bg-[#111210] dark:text-stone-200 dark:ring-stone-700">
                        Helpline: {extras.districtPortal.phone}
                      </span>
                    )}
                    {extras.districtPortal?.whosWhoUrl && (
                      <a
                        href={extras.districtPortal.whosWhoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2.5 py-1 font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300"
                      >
                        District Who&apos;s Who <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {extras.wikidataUrl && (
                      <a
                        href={extras.wikidataUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1 font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300"
                      >
                        Wikidata <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                {extras?.photoLicense && (
                  <p className="text-[10px] text-stone-400">
                    Portrait license: {extras.photoLicense}
                  </p>
                )}
              </section>
            )}

            {/* Live News Headlines for this specific chair */}
            {extras?.news && extras.news.length > 0 && (
              <section className="rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#171614] dark:text-white">
                  <span className="h-2 w-2 rounded-full bg-[#d9480f]" />
                  Recent News Mentions
                </h2>
                <p className="mt-0.5 text-[11px] text-stone-400">
                  Live headlines via Google News India RSS (cached 12h) for context before you rate.
                </p>
                <div className="mt-3 space-y-2">
                  {extras.news.map((item, idx) => (
                    <a
                      key={idx}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-2 rounded-xl bg-[#faf8f4] px-3.5 py-2.5 text-xs font-medium text-stone-800 transition hover:bg-orange-50/70 hover:text-[#d9480f] dark:bg-[#141512] dark:text-stone-200"
                    >
                      <span>{item.headline}</span>
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-60" />
                    </a>
                  ))}
                </div>
              </section>
            )}

            {/* Lazy-Loaded CAG Audit & Oversight Reports */}
            {extras && extras.cagReports.length > 0 && (
              <section className="rounded-2xl border border-teal-200 bg-teal-50/50 p-5 dark:border-teal-500/30 dark:bg-teal-950/20">
                <h2 className="text-sm font-extrabold text-teal-950 dark:text-teal-200">
                  Audit &amp; Oversight (CAG Reports · {profile.roleCategory === "MP" ? "Union" : profile.state})
                </h2>
                <p className="mt-0.5 text-[11px] text-teal-800/80 dark:text-teal-300/80">
                  Official Comptroller and Auditor General reports audit the government, not
                  an individual person.
                </p>
                <div className="mt-3 space-y-2.5">
                  {extras.cagReports.map((rep, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-white p-3 text-xs ring-1 ring-teal-200/70 dark:bg-[#1a1b18] dark:ring-teal-800/50"
                    >
                      <div className="font-bold text-[#171614] dark:text-white">{rep.title}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-stone-500">
                        <span>{rep.report_no || rep.year}</span>
                        {rep.as_of && <span>· Period {rep.as_of}</span>}
                        {rep.source_url && (
                          <a
                            href={rep.source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-[#d9480f] hover:underline"
                          >
                            Read PDF <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Rating Breakdown (0★–5★ Histogram) + Sub-Criteria */}
            <section className="grid gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-2 dark:border-slate-800 dark:bg-[#111a2b]">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Citizen Score Distribution (0★–5★)
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Confidence: <strong>{profile.stats.confidence}</strong> ({profile.stats.ratingCount}{" "}
                  {profile.stats.ratingCount === 1 ? "rating" : "ratings"}) · Bayesian avg:{" "}
                  <strong className={scoreTone.text}>
                    {profile.stats.bayesianScore !== null
                      ? profile.stats.bayesianScore.toFixed(1)
                      : "--"}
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

                        <VerifiedReplyBox ratingId={rev.id} />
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
          <div id="rate-form" className="scroll-mt-20">
            <RatingSidebar profile={profile} onUpdated={(next) => setProfile(next)} />
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Action Bar (Share + 1-Tap Jump to Rate Form) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4ddd1] bg-[#f6f2ea]/95 px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden dark:border-[#2a2b26] dark:bg-[#111210]/95">
        <div className="flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="truncate text-xs font-extrabold text-[#171614] dark:text-white">
              {profile.title}
            </div>
            <div className="text-[11px] font-semibold text-stone-500 dark:text-stone-400">
              {profile.stats.rawAverage !== null
                ? `${profile.stats.rawAverage.toFixed(1)}/5 (${profile.stats.ratingCount} ${
                    profile.stats.ratingCount === 1 ? "vote" : "votes"
                  })`
                : "Unrated - be first"}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label="Share profile"
              onClick={async () => {
                const res = await nativeShareOrCopy({
                  title: `${profile.title} - KursiMeter`,
                  text: `Check and rate ${profile.title} on KursiMeter (0.0-5.0 citizen meter):`,
                  url: window.location.href,
                });
                if (res === "copied") showToast("Profile link copied!");
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dfd8ca] bg-white text-[#171614] dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-200"
            >
              <Share2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                document.getElementById("rate-form")?.scrollIntoView({ behavior: "smooth" })
              }
              className="h-10 rounded-xl bg-[#d9480f] px-4 text-xs font-extrabold text-white shadow-xs"
            >
              Rate (0-5)
            </button>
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
