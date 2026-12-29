import React from "react";
import { CalendarCheck, ExternalLink, Vote } from "lucide-react";

export const metadata = {
  title: "Elections & Term Cycles",
  description:
    "How Lok Sabha, Vidhan Sabha, and local body terms work in India plus official ECI voter resources.",
};

const CYCLES = [
  {
    title: "Lok Sabha (General Election)",
    term: "5 Years · Current: 18th LS (2024–2029)",
    desc: "Elects 543 Members of Parliament directly across parliamentary constituencies. Next scheduled general election: 2029.",
  },
  {
    title: "Rajya Sabha (Upper House)",
    term: "6 Years · Staggered (⅓ retire every 2 years)",
    desc: "Permanent house representing Indian states and union territories; members are elected by state MLAs.",
  },
  {
    title: "Vidhan Sabha (State Assemblies)",
    term: "5 Years · Varies by State",
    desc: "Elects MLAs state-by-state on staggered schedules managed by the Election Commission of India.",
  },
  {
    title: "Municipal & Panchayat Elections",
    term: "5 Years · State Election Commissions",
    desc: "Elects Corporators, Mayors, and Sarpanches — responsible for everyday ward roads, waste, drains & streetlights.",
  },
];

export default function ElectionsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-900 dark:bg-indigo-500/20 dark:text-indigo-300">
        <Vote className="h-3.5 w-3.5" />
        Elections &amp; Voter Tools
      </div>
      <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
        India&apos;s Election Cycles
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
        Track term windows and verify official voter roll &amp; candidate affidavit links
        directly from government portals.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {CYCLES.map((c) => (
          <div
            key={c.title}
            className="rounded-2xl border border-[#e6dfd3] bg-white p-5 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#d9480f]">
              <CalendarCheck className="h-3.5 w-3.5" />
              {c.term}
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold text-[#171614] dark:text-white">
              {c.title}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              {c.desc}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-8 rounded-2xl border border-teal-200 bg-teal-50/70 p-5 dark:border-teal-500/30 dark:bg-teal-950/20">
        <h2 className="text-sm font-extrabold text-teal-950 dark:text-teal-200">
          Official Election Commission &amp; Audit Portals
        </h2>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold">
          {[
            ["Election Commission (eci.gov.in)", "https://www.eci.gov.in"],
            ["Check Voter Roll (voters.eci.gov.in)", "https://voters.eci.gov.in"],
            ["Candidate Affidavits (myneta.info)", "https://www.myneta.info"],
            ["CAG Audit Reports (cag.gov.in)", "https://cag.gov.in"],
            ["Digital Sansad (sansad.in)", "https://sansad.in"],
          ].map(([label, url]) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-white px-3.5 py-2 text-teal-900 ring-1 ring-teal-200 hover:bg-teal-100 dark:bg-[#1a1b18] dark:text-teal-200 dark:ring-teal-700"
            >
              {label} <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
