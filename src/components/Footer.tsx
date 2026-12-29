import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#e4ddd1] bg-white dark:border-[#2a2b26] dark:bg-[#151613]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <span className="font-display text-xl font-bold text-[#171614] dark:text-[#f5f3ee]">
              {APP_NAME}
            </span>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-stone-500 dark:text-stone-400">
              Independent public report cards for every chair in India — MPs, MLAs,
              Corporators, DM/Collector, GST, Police &amp; Municipal offices. Fact and
              opinion are always kept separate.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-10 gap-y-2 text-xs font-semibold text-stone-600 dark:text-stone-300">
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                Explore
              </span>
              <Link href="/" className="hover:text-[#d9480f]">Explore Chairs</Link>
              <Link href="/compare" className="hover:text-[#d9480f]">Compare Side-by-Side</Link>
              <Link href="/who" className="hover:text-[#d9480f]">Who Fixes It?</Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                Trust &amp; Policy
              </span>
              <Link href="/guidelines" className="hover:text-[#d9480f]">Methodology</Link>
              <Link href="/privacy" className="hover:text-[#d9480f]">Privacy (DPDP Act)</Link>
              <Link href="/grievance" className="hover:text-[#d9480f]">Right of Reply</Link>
            </div>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#faf8f4] p-3.5 text-[11px] leading-relaxed text-stone-700 dark:border-stone-700 dark:bg-[#1a1b18] dark:text-stone-300">
            <strong>Disclaimer:</strong> Citizen ratings reflect subjective service
            experiences, not official evaluations, legal findings, or election endorsements.
            Declared pending court cases are informational only and never scored.
          </div>
        </div>
        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-stone-100 pt-5 text-[11px] text-stone-400 sm:flex-row sm:items-center dark:border-stone-800">
          <span>© {new Date().getFullYear()} {APP_NAME} · Non-partisan civic project</span>
          <span>
            Sources: Digital Sansad · ECI/MyNeta · Wikidata (CC0) · RankYourPolitician seed (MIT)
          </span>
        </div>
      </div>
    </footer>
  );
}
