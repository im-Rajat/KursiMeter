"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Compass,
  ExternalLink,
  Lightbulb,
} from "lucide-react";
import { ROLE_META, WHO_ISSUES } from "@/lib/constants";

export default function WhoPage() {
  const [selectedId, setSelectedId] = useState(WHO_ISSUES[0].id);
  const selected = WHO_ISSUES.find((i) => i.id === selectedId) ?? WHO_ISSUES[0];
  const roleMeta = ROLE_META[selected.primaryRole];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-2xl">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300">
          <Compass className="h-3.5 w-3.5" />
          Civic Triage Wizard
        </div>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Facing a problem? Find who&apos;s actually responsible.
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Pick an everyday issue below to see the right chair, escalation ladder, and
          avoid blaming the wrong representative.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Issue Picker */}
        <div className="space-y-2">
          {WHO_ISSUES.map((issue) => {
            const active = issue.id === selected.id;
            return (
              <button
                key={issue.id}
                type="button"
                onClick={() => setSelectedId(issue.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left text-xs font-bold transition ${
                  active
                    ? "border-amber-400 bg-[#0b1a2e] text-white shadow-md dark:bg-amber-400 dark:text-slate-950"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111a2b] dark:text-slate-200"
                }`}
              >
                <span>{issue.label}</span>
                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" />
              </button>
            );
          })}
        </div>

        {/* Result Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${roleMeta.badgeClass}`}>
              Primary: {roleMeta.label}
            </span>
            {selected.portalHint && (
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                <ExternalLink className="h-3 w-3" />
                {selected.portalHint}
              </span>
            )}
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
            {selected.label}
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Primary Office / Chair
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {selected.primaryOffice}
              </div>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                Parallel Escalation Lever
              </div>
              <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                {selected.secondaryLever}
              </div>
            </div>
          </div>

          {/* Escalation Ladder */}
          <div className="mt-6">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Escalation Chain (Bottom to Top)
            </h3>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {selected.escalationChain.map((step, idx) => (
                <React.Fragment key={step}>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-800 shadow-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-extrabold text-slate-950">
                      {idx + 1}
                    </span>
                    {step}
                  </span>
                  {idx < selected.escalationChain.length - 1 && (
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <p>{selected.whatYouCanDo}</p>
          </div>

          <div className="mt-6">
            <Link
              href={`/?role=${selected.primaryRole}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#0b1a2e] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 dark:bg-amber-400 dark:text-slate-950"
            >
              Browse &amp; Rate {roleMeta.shortLabel} Profiles
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
