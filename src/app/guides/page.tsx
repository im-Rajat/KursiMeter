import React from "react";
import Link from "next/link";
import { BookOpen, ExternalLink } from "lucide-react";

export const metadata = {
  title: "Citizen Guides & Audit Links",
  description:
    "Step-by-step plain-English guides for filing an RTI, escalating a GST delay, tracking MPLADS, and checking CAG audit reports.",
};

const GUIDES = [
  {
    title: "How to File an RTI in 5 Minutes",
    steps: [
      "Identify the exact Public Authority (central ministry, state dept, municipality, or collectorate).",
      "Write crisp factual questions — ask for records, dates, bills, or file notings (not opinions).",
      "Submit online at rtionline.gov.in (₹10 fee; free for BPL) or by postal order / court fee stamp.",
      "Save the registration number. If no reply comes in 30 days, file a First Appeal inside 30 days.",
    ],
    link: { label: "rtionline.gov.in", url: "https://rtionline.gov.in" },
  },
  {
    title: "How to Escalate a Stuck GST Registration or Refund",
    steps: [
      "Keep your ARN (Application Reference Number) and all uploaded reply acknowledgements ready.",
      "Check if a Deficiency Memo or SCN query is pending on your GST dashboard.",
      "Raise a grievance ticket on selfservice.gstsystem.in quoting the ARN & exact date count.",
      "Escalate unresolved central GST delays to CPGRAMS (pgportal.gov.in) under CBIC.",
    ],
    link: { label: "selfservice.gstsystem.in", url: "https://selfservice.gstsystem.in" },
  },
  {
    title: "How to Get Local Roads, Drains & Garbage Fixed",
    steps: [
      "Take clear daytime photos showing the exact landmark / street / pole number.",
      "File the complaint on your city's Municipal App (Swachhata App or local Nagar Nigam portal).",
      "Wait 48–72 hours; keep the complaint ID even if marked 'closed' falsely.",
      "Escalate to your Ward Corporator / Municipal Commissioner or State CM Helpline.",
    ],
    link: { label: "Who Fixes It? Wizard", url: "/who" },
  },
  {
    title: "How to Read CAG Audit Reports & MPLADS Data",
    steps: [
      "Visit cag.gov.in → Reports to inspect official Union & State spending audits.",
      "Check MPLADS fund allocation and utilization updates on the official eSakshi portal.",
      "Compare Official Record (facts) separately from Citizen Meter scores (service experience).",
    ],
    link: { label: "cag.gov.in", url: "https://cag.gov.in" },
  },
];

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
        <BookOpen className="h-3.5 w-3.5" />
        Action Guides &amp; Audit Reports
      </div>
      <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
        Practical Citizen Guides
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
        Short, step-by-step playbooks to get real public work done — plus direct links to
        official audit reports.
      </p>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {GUIDES.map((g) => {
          const isExternal = g.link.url.startsWith("http");
          return (
            <article
              key={g.title}
              className="flex flex-col rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <h2 className="font-display text-xl font-bold text-[#171614] dark:text-white">
                {g.title}
              </h2>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {g.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              <div className="mt-auto pt-4">
                {isExternal ? (
                  <a
                    href={g.link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#d9480f] hover:underline"
                  >
                    Open {g.link.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <Link
                    href={g.link.url}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0f766e] hover:underline dark:text-teal-400"
                  >
                    Open {g.link.label} →
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
