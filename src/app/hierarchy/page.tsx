import React from "react";
import Link from "next/link";
import { ArrowDown, Building2, Landmark, Network, Users } from "lucide-react";

export const metadata = {
  title: "Org Chart of India",
  description:
    "How government power flows in India - from you the citizen through Elected Representatives and Administrative Officers.",
};

const TIERS = [
  {
    level: "Tier 0 · Source of Power",
    title: "You - The Citizen & Voter",
    color: "border-[#d9480f] bg-orange-50/70 dark:border-orange-500/40 dark:bg-orange-500/10",
    elected: "Elect MPs, MLAs, Corporators & Sarpanches every 5 years.",
    admin: "Fund public salaries via taxes; entitled to RTPS, RTI & Jan Sunwai services.",
  },
  {
    level: "Tier 1 · National (Union)",
    title: "Parliament & Central Ministries",
    color: "border-stone-300 bg-white dark:border-stone-700 dark:bg-[#1a1b18]",
    elected: "Lok Sabha (543 MPs) & Rajya Sabha (245 MPs) · Prime Minister & Union Cabinet.",
    admin: "Cabinet Secretary → Ministry Secretaries → CBIC / Central GST / Railways / NHAI.",
    href: "/?role=MP",
    cta: "Browse MPs",
  },
  {
    level: "Tier 2 · State / UT",
    title: "State Assembly & Secretariat",
    color: "border-stone-300 bg-white dark:border-stone-700 dark:bg-[#1a1b18]",
    elected: "Vidhan Sabha (MLAs) & Vidhan Parishad (MLCs) · Chief Minister & State Ministers.",
    admin: "Chief Secretary → Principal Secretaries → DGP (Police) / State Commercial Tax (GST) / PWD.",
    href: "/?role=MLA",
    cta: "Browse MLAs",
  },
  {
    level: "Tier 3 · District",
    title: "District Administration",
    color: "border-teal-300 bg-teal-50/60 dark:border-teal-500/30 dark:bg-teal-950/20",
    elected: "Zilla Parishad / DISHA Committee (chaired by MP & attended by MLAs).",
    admin: "DM / District Collector · SP / Commissioner of Police · GST Ward Office · CMO / DEO.",
    href: "/?role=DM",
    cta: "Browse District Offices",
  },
  {
    level: "Tier 4 · Neighborhood / Village",
    title: "City Ward, Block & Gram Panchayat",
    color: "border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/30 dark:bg-emerald-950/20",
    elected: "Mayor & Municipal Corporator (Urban) · Sarpanch & Ward Panch (Rural).",
    admin: "Municipal Commissioner · Tehsildar / SDM · SHO (Local Police Station) · Patwari / Lekhpal.",
    href: "/?role=MUNICIPAL",
    cta: "Browse Municipal Offices",
  },
];

export default function HierarchyPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-900 dark:bg-teal-500/20 dark:text-teal-300">
        <Network className="h-3.5 w-3.5" />
        Org Chart of India
      </div>
      <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
        How power &amp; accountability flow in India
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
        Two parallel chains serve every Indian citizen: <strong>elected lawmakers</strong> (who
        pass laws and allocate funds) and <strong>permanent officials</strong> (who actually
        execute services day to day).
      </p>

      <div className="mt-8 space-y-3">
        {TIERS.map((tier, idx) => (
          <React.Fragment key={tier.level}>
            <section className={`rounded-2xl border-2 p-5 shadow-xs ${tier.color}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    {tier.level}
                  </div>
                  <h2 className="mt-1 font-display text-xl font-bold text-[#171614] dark:text-white">
                    {tier.title}
                  </h2>
                </div>
                {tier.href && (
                  <Link
                    href={tier.href}
                    className="rounded-xl bg-[#171614] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#d9480f] dark:bg-[#d9480f]"
                  >
                    {tier.cta} →
                  </Link>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-white/80 p-3 text-xs leading-relaxed ring-1 ring-stone-200/70 dark:bg-[#111210]/60 dark:ring-stone-800">
                  <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#c2410c] dark:text-orange-300">
                    {idx === 0 ? <Users className="h-3.5 w-3.5" /> : <Landmark className="h-3.5 w-3.5" />}
                    Elected Track
                  </div>
                  <p className="text-stone-700 dark:text-stone-300">{tier.elected}</p>
                </div>
                <div className="rounded-xl bg-white/80 p-3 text-xs leading-relaxed ring-1 ring-stone-200/70 dark:bg-[#111210]/60 dark:ring-stone-800">
                  <div className="mb-1 flex items-center gap-1.5 font-extrabold text-teal-800 dark:text-teal-300">
                    <Building2 className="h-3.5 w-3.5" />
                    Administrative / Service Track
                  </div>
                  <p className="text-stone-700 dark:text-stone-300">{tier.admin}</p>
                </div>
              </div>
            </section>
            {idx < TIERS.length - 1 && (
              <div className="flex justify-center">
                <ArrowDown className="h-5 w-5 text-stone-400" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
