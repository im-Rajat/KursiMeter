import Link from "next/link";
import { Gauge } from "lucide-react";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0d1522]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0b1a2e] text-amber-400 dark:bg-amber-400 dark:text-slate-950">
                <Gauge className="h-4 w-4" />
              </div>
              <span className="font-extrabold text-slate-900 dark:text-white">
                {APP_NAME}
              </span>
            </div>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              {APP_TAGLINE}. Independent, non-partisan citizen feedback paired separately
              with source-cited public records.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-8 gap-y-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
            <div className="flex flex-col gap-2">
              <span className="text-[11px] uppercase tracking-wide text-slate-400">
                Explore
              </span>
              <Link href="/" className="hover:text-amber-600">Directory</Link>
              <Link href="/compare" className="hover:text-amber-600">Compare</Link>
              <Link href="/who" className="hover:text-amber-600">Who Does What?</Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[11px] uppercase tracking-wide text-slate-400">
                Trust & Legal
              </span>
              <Link href="/guidelines" className="hover:text-amber-600">Guidelines & Methodology</Link>
              <Link href="/privacy" className="hover:text-amber-600">Privacy (DPDP Act)</Link>
              <Link href="/grievance" className="hover:text-amber-600">Right of Reply / Grievance</Link>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-[11px] leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
            <strong className="font-bold">Disclaimer (Phase 1 Demo):</strong> All profiles,
            ratings, and numbers currently shown are <strong>fictional demo entries</strong>{" "}
            for testing. Citizen ratings represent subjective opinions, not official evaluations,
            legal findings, or election endorsements.
          </div>
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-5 text-[11px] text-slate-400 sm:flex-row sm:items-center dark:border-slate-800">
          <span>© {new Date().getFullYear()} {APP_NAME} · Non-partisan civic project</span>
          <span>No raw IP addresses stored · Salted voter deduplication</span>
        </div>
      </div>
    </footer>
  );
}
