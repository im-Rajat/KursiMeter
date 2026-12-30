import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Landmark, MapPin, ShieldCheck } from "lucide-react";
import { listProfiles } from "@/lib/repository";
import { ProfileCard } from "@/components/ProfileCard";

export const dynamic = "force-dynamic";

function slugToTitle(s: string): string {
  return decodeURIComponent(s)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string; district: string }>;
}): Promise<Metadata> {
  const { state, district } = await params;
  const stateName = slugToTitle(state);
  const districtName = slugToTitle(district);
  return {
    title: `${districtName}, ${stateName} Report Card - MP, MLA, DM, GST, Police & Municipal`,
    description: `Check and rate every elected representative and permanent public office in ${districtName}, ${stateName} on KursiMeter (0–5 Citizen Meter, separate from verified public records).`,
  };
}

export default async function DistrictReportCardPage({
  params,
}: {
  params: Promise<{ state: string; district: string }>;
}) {
  const { state, district } = await params;
  const stateName = slugToTitle(state);
  const districtName = slugToTitle(district);

  const data = await listProfiles({
    state: stateName,
    district: districtName,
    sort: "trending",
    page: 1,
    limit: 50,
    includeMeta: false,
  });

  if (data.items.length === 0) {
    notFound();
  }

  const mps = data.items.filter((p) => p.roleCategory === "MP");
  const mlas = data.items.filter(
    (p) => p.roleCategory === "MLA" || p.roleCategory === "MLC" || p.roleCategory === "CORPORATOR"
  );
  const offices = data.items.filter((p) => p.entityType === "office");

  const resolvedState = data.items[0].state;
  const resolvedDistrict = districtName;
  const totalVotes = data.items.reduce((sum, p) => sum + p.stats.ratingCount, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link
        href={`/?state=${encodeURIComponent(resolvedState)}&district=${encodeURIComponent(resolvedDistrict)}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-[#d9480f] dark:text-stone-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Open in Directory Filter
      </Link>

      {/* Editorial District Header */}
      <header className="mt-4 rounded-3xl border-2 border-[#171614] bg-white p-6 shadow-[6px_6px_0_#171614] sm:p-8 dark:border-stone-700 dark:bg-[#1a1b18] dark:shadow-[6px_6px_0_#d9480f]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
            <MapPin className="h-3.5 w-3.5" />
            District Report Card
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Dual-Axis Verified &amp; Citizen Meter
          </span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-5xl dark:text-white">
          {resolvedDistrict}, {resolvedState}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
          Every representative and public office serving {resolvedDistrict} in one shareable
          report card - compare official records separately from real citizen ratings.
        </p>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-[#efe9de] pt-4 text-xs font-bold text-stone-700 dark:border-stone-800 dark:text-stone-200">
          <span className="rounded-xl bg-[#faf8f4] px-3 py-1.5 ring-1 ring-[#e4ddd1] dark:bg-[#141512] dark:ring-stone-700">
            {mps.length} {mps.length === 1 ? "MP" : "MPs"}
          </span>
          <span className="rounded-xl bg-[#faf8f4] px-3 py-1.5 ring-1 ring-[#e4ddd1] dark:bg-[#141512] dark:ring-stone-700">
            {mlas.length} {mlas.length === 1 ? "MLA / MLC" : "MLAs / MLCs"}
          </span>
          <span className="rounded-xl bg-[#faf8f4] px-3 py-1.5 ring-1 ring-[#e4ddd1] dark:bg-[#141512] dark:ring-stone-700">
            {offices.length} Public {offices.length === 1 ? "Office" : "Offices"}
          </span>
          {totalVotes > 0 && (
            <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:ring-emerald-700">
              {totalVotes} Citizen {totalVotes === 1 ? "Vote" : "Votes"}
            </span>
          )}
        </div>
      </header>

      {mps.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold text-[#171614] dark:text-white">
            <Landmark className="h-5 w-5 text-[#d9480f]" />
            Members of Parliament (MP)
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {mps.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}

      {mlas.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold text-[#171614] dark:text-white">
            <Landmark className="h-5 w-5 text-[#d9480f]" />
            State Legislators (MLA / MLC)
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {mlas.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}

      {offices.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 flex items-center gap-2 font-display text-2xl font-bold text-[#171614] dark:text-white">
            <Building2 className="h-5 w-5 text-[#0f766e]" />
            Permanent District Public Offices
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {offices.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
