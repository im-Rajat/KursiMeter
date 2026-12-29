import React from "react";
import { BookOpenCheck, Scale, ShieldCheck, Users } from "lucide-react";

export const metadata = {
  title: "Guidelines & Methodology",
};

export default function GuidelinesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-900 dark:bg-teal-500/20 dark:text-teal-300">
        <BookOpenCheck className="h-3.5 w-3.5" />
        Civic Charter &amp; Methodology
      </div>
      <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        How KursiMeter Stays Fair &amp; Neutral
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Clear, public rules designed to keep KursiMeter useful for citizens, fair to
        officials, and resistant to spam or partisan brigading.
      </p>

      <div className="mt-8 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300">
            <ShieldCheck className="h-5 w-5" />
            <h2 className="text-lg font-extrabold">1. Dual Un-Merged Score Axes</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <strong>Fact and opinion are never blended.</strong> Verified official records
            (attendance, debates, questions, source-cited public links) live in their own{" "}
            <strong className="text-teal-700 dark:text-teal-300">teal</strong> panel.
            Citizen ratings live separately in{" "}
            <strong className="text-amber-600 dark:text-amber-300">amber</strong>. Union
            Ministers are grouped in a separate cohort from backbench MPs so exempt metrics
            do not skew rankings. Declared pending court cases are informational only and
            never scored.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300">
            <Scale className="h-5 w-5" />
            <h2 className="text-lg font-extrabold">
              2. Strict 0.0–5.0 Scale &amp; Fair Bayesian Math
            </h2>
          </div>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong>0.0 is explicitly valid</strong> (no forced minimum 1.0).
            </li>
            <li>
              <strong>Sub-criteria start unset</strong> until a voter actively scores them —
              preventing fake default-3.0 bias.
            </li>
            <li>
              <strong>Bayesian Weighted Average:</strong>{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                (v / (v + 8)) × R + (8 / (v + 8)) × C
              </code>{" "}
              prevents a single extreme vote from topping the leaderboard. Profiles need{" "}
              <strong>5+ ratings</strong> to enter ranked sorting.
            </li>
            <li>
              <strong>Tenure-aware offices:</strong> Permanent public offices (DM, GST,
              Police, Municipal) track transfers via separate tenure records so past work
              never disappears.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-[#111a2b]">
          <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-300">
            <Users className="h-5 w-5" />
            <h2 className="text-lg font-extrabold">
              3. Citizen Review Standards &amp; Anti-Brigading
            </h2>
          </div>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              One active rating per voter per chair (returning voters update their existing
              score rather than flooding duplicates).
            </li>
            <li>
              Server-side English &amp; Hinglish filters block slurs, mobile numbers, emails,
              and Aadhaar-like 12-digit numbers.
            </li>
            <li>
              <strong>3+ independent flags auto-hide</strong> a review pending moderation.
            </li>
            <li>
              In production (Phase 2), <strong>Cloudflare Turnstile</strong> and{" "}
              <strong>salted rotating IP hashes</strong> guard against bots and IT cells.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
