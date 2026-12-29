import React from "react";
import Link from "next/link";
import { Building2, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "For Leaders & Public Offices",
};

export default function ForLeadersPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-900 dark:bg-teal-500/20 dark:text-teal-300">
        <Building2 className="h-3.5 w-3.5" />
        Fairness &amp; Official Participation
      </div>
      <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
        For Elected Representatives &amp; Public Offices
      </h1>
      <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
        KursiMeter is designed to reward responsive governance and give every chair a fair,
        transparent way to share facts and respond to citizens.
      </p>

      <div className="mt-8 space-y-4">
        {[
          {
            title: "Post a Verified Official Clarification",
            desc: "Representatives and district offices verified via official .gov.in or .nic.in channels can post a factual Right-of-Reply note shown directly on their profile.",
          },
          {
            title: "Report Officer Transfers & Term Changes",
            desc: "Permanent offices (DM, GST, Police, Municipal) track separate tenure records so incoming officers are never unfairly penalized for a predecessor's backlog.",
          },
          {
            title: "Flag Abuse, Doxxing, or Coordinated Brigading",
            desc: "Every review has a Report button. Three independent flags automatically hide a review pending moderation. Personal phone numbers, Aadhaar IDs, and slurs are blocked automatically.",
          },
          {
            title: "Request Factual Data Corrections",
            desc: "If an attendance metric, portal URL, email, or constituency detail is outdated, submit a Correction request with an official source URL.",
          },
        ].map((item) => (
          <div
            key={item.title}
            className="flex items-start gap-3 rounded-2xl border border-[#e6dfd3] bg-white p-5 dark:border-[#2d2e29] dark:bg-[#1a1b18]"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
            <div>
              <h2 className="text-sm font-extrabold text-[#171614] dark:text-white">
                {item.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {item.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/grievance"
          className="rounded-xl bg-[#171614] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#d9480f] dark:bg-[#d9480f]"
        >
          Open Right of Reply / Grievance
        </Link>
        <Link
          href="/guidelines"
          className="rounded-xl border border-[#dcd4c6] bg-white px-5 py-2.5 text-xs font-bold text-[#171614] dark:border-stone-700 dark:bg-[#1a1b18] dark:text-white"
        >
          Read Our Methodology
        </Link>
      </div>
    </div>
  );
}
