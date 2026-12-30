"use client";

import React, { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldAlert, XCircle } from "lucide-react";
import { useApp } from "./AppProvider";

interface ModerationData {
  reports: Array<{
    id: string;
    ratingId: string;
    profileSlug: string;
    reviewSnippet: string;
    reason: string;
    notes?: string;
    status: string;
    createdAt: string;
  }>;
  submissions: Array<{
    id: string;
    requestType: string;
    title: string;
    roleCategory: string;
    state: string;
    district: string;
    jurisdiction: string;
    pinCodes: string[];
    sourceUrl?: string;
    notes?: string;
    status: string;
    createdAt: string;
  }>;
  flaggedRatings: Array<{
    id: string;
    profileTitle: string;
    overallScore: number;
    reviewText?: string;
    tags: string[];
    flagCount: number;
    status: string;
  }>;
  velocityAlerts?: Array<{
    profileTitle: string;
    profileSlug: string;
    score: number;
    count: number;
  }>;
  stats: {
    openReports: number;
    pendingSubmissions: number;
    hiddenRatings: number;
    velocityAlertCount?: number;
  };
}

export function ModerationClient() {
  const { showToast } = useApp();
  const [password, setPassword] = useState("");
  const [authedPassword, setAuthedPassword] = useState<string | null>(null);
  const [queue, setQueue] = useState<ModerationData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function loadQueue(pw: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderation", {
        headers: { "x-admin-password": pw },
        cache: "no-store",
      });
      if (!res.ok) {
        setError("Invalid admin password.");
        setAuthedPassword(null);
        setQueue(null);
        return;
      }
      const data = (await res.json()) as ModerationData;
      setAuthedPassword(pw);
      setQueue(data);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  async function runAction(
    kind: "rating" | "submission" | "report",
    id: string,
    action: "publish" | "hide" | "approve" | "reject" | "dismiss"
  ) {
    if (!authedPassword) return;
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": authedPassword,
      },
      body: JSON.stringify({ kind, id, action }),
    });
    if (!res.ok) {
      showToast("Action failed.");
      return;
    }
    const data = await res.json();
    setQueue(data.queue);
    showToast(`Updated (${action})`);
  }

  if (!queue) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0b1a2e] text-amber-400 dark:bg-amber-400 dark:text-slate-950">
            <KeyRound className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
            Moderation Console
          </h1>
          <p className="mt-1 text-xs leading-relaxed text-stone-500 dark:text-stone-400">
            Protected write console for approving suggested profiles/transfers and reviewing
            flagged citizen reports. Enter your configured <code>ADMIN_PASSWORD</code> to
            continue.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadQueue(password);
            }}
            className="mt-4 space-y-3"
          >
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
            />
            {error && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">{error}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#0b1a2e] py-2.5 text-sm font-extrabold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950"
            >
              {busy ? "Checking..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            Moderation Queue
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review citizen flags, auto-hidden reviews, and new/transfer submissions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadQueue(authedPassword!)}
          className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-bold dark:border-slate-700"
        >
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="text-2xl font-extrabold text-amber-600">{queue.stats.pendingSubmissions}</div>
          <div className="text-xs text-slate-500">Pending Submissions</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="text-2xl font-extrabold text-rose-600">{queue.stats.openReports}</div>
          <div className="text-xs text-slate-500">Open Reports</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="text-2xl font-extrabold text-slate-700 dark:text-white">{queue.stats.hiddenRatings}</div>
          <div className="text-xs text-slate-500">Hidden Reviews</div>
        </div>
      </div>

      {/* Velocity / Brigading Alerts */}
      {queue.velocityAlerts && queue.velocityAlerts.length > 0 && (
        <section className="mt-6 rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 dark:border-amber-600 dark:bg-amber-950/30">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-amber-900 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 text-amber-600" />
            Brigading / Velocity Spike Alerts (Last 60 min)
          </h2>
          <div className="mt-2.5 space-y-1.5 text-xs text-amber-900 dark:text-amber-100">
            {queue.velocityAlerts.map((a) => (
              <div
                key={`${a.profileSlug}-${a.score}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2 dark:bg-slate-900/60"
              >
                <span>
                  <strong>{a.profileTitle}</strong> received{" "}
                  <strong>{a.count} identical {a.score.toFixed(1)}/5</strong> ratings within the
                  last hour.
                </span>
                {a.profileSlug && (
                  <a
                    href={`/profile/${a.profileSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-[#d9480f] underline"
                  >
                    Inspect Chair
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Submissions */}
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111a2b]">
        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
          Suggested Profiles &amp; Transfer Updates ({queue.submissions.length})
        </h2>
        <div className="mt-3 space-y-3">
          {queue.submissions.length === 0 ? (
            <p className="text-xs text-slate-400">No submissions yet.</p>
          ) : (
            queue.submissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300">
                      {s.requestType.replace("_", " ")}
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">{s.title}</span>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold capitalize dark:bg-slate-800">
                      {s.status}
                    </span>
                  </div>
                  <div className="text-slate-500">
                    {s.roleCategory} · {s.jurisdiction} · {s.district}, {s.state}{" "}
                    {s.pinCodes.length > 0 ? `· PIN: ${s.pinCodes.join(", ")}` : ""}
                  </div>
                  {s.notes && <div className="text-slate-600 dark:text-slate-300">{s.notes}</div>}
                </div>
                {s.status === "pending" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => runAction("submission", s.id, "approve")}
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-bold text-white"
                    >
                      <CheckCircle2 className="h-3 w-3" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction("submission", s.id, "reject")}
                      className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 font-bold text-white"
                    >
                      <XCircle className="h-3 w-3" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Flagged / Hidden Ratings */}
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111a2b]">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-rose-500" />
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Flagged &amp; Hidden Reviews ({queue.flaggedRatings.length})
          </h2>
        </div>
        <div className="mt-3 space-y-3">
          {queue.flaggedRatings.length === 0 ? (
            <p className="text-xs text-slate-400">All clear - no flagged reviews right now.</p>
          ) : (
            queue.flaggedRatings.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/40 p-3.5 text-xs dark:border-rose-500/20 dark:bg-rose-500/5"
              >
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {r.profileTitle} · {r.overallScore.toFixed(1)}/5 ·{" "}
                    <span className="text-rose-600">{r.flagCount} flags ({r.status})</span>
                  </div>
                  <p className="mt-1 text-slate-700 dark:text-slate-300">
                    {r.reviewText || r.tags.join(", ")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => runAction("rating", r.id, "publish")}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-bold text-white"
                  >
                    <Eye className="h-3 w-3" /> Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => runAction("rating", r.id, "hide")}
                    className="inline-flex items-center gap-1 rounded-full bg-slate-700 px-3 py-1 font-bold text-white"
                  >
                    <EyeOff className="h-3 w-3" /> Keep Hidden
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
