import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowLeft, Building2, Landmark, MapPin } from "lucide-react";
import { listProfiles } from "@/lib/repository";
import { ProfileCard } from "@/components/ProfileCard";

export const dynamic = "force-dynamic";

const STATE_BY_CODE: Record<string, string> = {
  an: "Andaman & Nicobar Islands",
  ap: "Andhra Pradesh",
  ar: "Arunachal Pradesh",
  as: "Assam",
  br: "Bihar",
  ch: "Chandigarh",
  cg: "Chhattisgarh",
  dn: "Dadra & Nagar Haveli and Daman & Diu",
  dl: "Delhi",
  ga: "Goa",
  gj: "Gujarat",
  hr: "Haryana",
  hp: "Himachal Pradesh",
  jk: "Jammu & Kashmir",
  jh: "Jharkhand",
  ka: "Karnataka",
  kl: "Kerala",
  la: "Ladakh",
  ld: "Lakshadweep",
  mp: "Madhya Pradesh",
  mh: "Maharashtra",
  mn: "Manipur",
  ml: "Meghalaya",
  mz: "Mizoram",
  nl: "Nagaland",
  od: "Odisha",
  or: "Odisha",
  py: "Puducherry",
  pb: "Punjab",
  rj: "Rajasthan",
  sk: "Sikkim",
  tn: "Tamil Nadu",
  tg: "Telangana",
  ts: "Telangana",
  tr: "Tripura",
  up: "Uttar Pradesh",
  uk: "Uttarakhand",
  wb: "West Bengal",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const stateName = STATE_BY_CODE[code.toLowerCase()];
  if (!stateName) return { title: "State Not Found" };
  return {
    title: `${stateName} MPs, MLAs & Public Offices Rating`,
    description: `Rate and compare MPs, MLAs, DM/Collector, GST, Police, and Municipal offices across ${stateName} on KursiMeter (0.0–5.0 scale).`,
  };
}

export default async function StatePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const stateName = STATE_BY_CODE[code.toLowerCase()];
  if (!stateName) notFound();

  const [electedRes, officesRes] = await Promise.all([
    listProfiles({ state: stateName, entityType: "elected", sort: "record", limit: 12, includeMeta: false }),
    listProfiles({ state: stateName, entityType: "office", limit: 12, includeMeta: false }),
  ]);

  return (
    <div className="editorial-bg min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-[#d9480f]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to All India
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
              <MapPin className="h-3.5 w-3.5" />
              State Report Card
            </div>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
              {stateName}
            </h1>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-300">
              <strong>{electedRes.total}</strong> elected representatives &amp;{" "}
              <strong>{officesRes.total}</strong> permanent public offices tracked.
            </p>
          </div>
          <Link
            href={`/?state=${encodeURIComponent(stateName)}`}
            className="rounded-xl bg-[#171614] px-4 py-2 text-xs font-bold text-white hover:bg-[#d9480f] dark:bg-[#d9480f]"
          >
            Filter All {stateName} Chairs →
          </Link>
        </div>

        {/* Elected Representatives */}
        <section className="mt-8">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-[#171614] dark:text-white">
              <Landmark className="h-5 w-5 text-[#d9480f]" />
              Top Elected Representatives ({electedRes.total})
            </h2>
            <Link
              href={`/?state=${encodeURIComponent(stateName)}&entityType=elected`}
              className="text-xs font-bold text-[#d9480f] hover:underline"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {electedRes.items.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        </section>

        {/* District Public Offices */}
        <section className="mt-12">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-[#171614] dark:text-white">
              <Building2 className="h-5 w-5 text-[#0f766e]" />
              District Public Offices - DM, GST, Police &amp; Municipal ({officesRes.total})
            </h2>
            <Link
              href={`/?state=${encodeURIComponent(stateName)}&entityType=office`}
              className="text-xs font-bold text-[#0f766e] hover:underline dark:text-teal-400"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {officesRes.items.map((p) => (
              <ProfileCard key={p.id} profile={p} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
