import React from "react";
import Link from "next/link";
import { ExternalLink, Scale } from "lucide-react";

export const metadata = {
  title: "Know Your Rights",
  description:
    "Key Indian citizen rights for dealing with public offices — RTI, RTPS timelines, FIR refusal rules, GST grievances & CPGRAMS.",
};

const RIGHTS = [
  {
    title: "Right to Information (RTI Act, 2005)",
    badge: "30-Day Reply",
    summary:
      "Any Indian citizen can ask public authorities for copies of official records, fund utilization, work orders, or file movement notes. Normal reply deadline is 30 days (48 hours for life & liberty).",
    portal: { label: "rtionline.gov.in", url: "https://rtionline.gov.in" },
  },
  {
    title: "Right to Public Services (State RTPS Acts)",
    badge: "Statutory Deadlines",
    summary:
      "Most Indian states legally guarantee caste, income, domicile, birth/death certificates, and land records inside 7–30 days. Delayed files can be escalated to the First & Second Appellate Officers (SDM / DM).",
    portal: { label: "Find your office", url: "/who" },
  },
  {
    title: "Police FIR Registration (BNSS Sec. 173)",
    badge: "Zero FIR Allowed",
    summary:
      "Police must register an FIR for cognizable offences — regardless of area (Zero FIR). If a station refuses, send a written complaint by registered post to the SP / Commissioner of Police or approach a Judicial Magistrate.",
    portal: { label: "Dial 112 / cybercrime.gov.in", url: "https://cybercrime.gov.in" },
  },
  {
    title: "GST Grievance & ARN Timelines",
    badge: "Self-Service Portal",
    summary:
      "Always save your Application Reference Number (ARN) for registrations, amendments, or refunds. Unexplained delays past statutory windows can be escalated on the official GST Grievance Redressal portal.",
    portal: { label: "selfservice.gstsystem.in", url: "https://selfservice.gstsystem.in" },
  },
  {
    title: "Central Public Grievances (CPGRAMS)",
    badge: "Online Tracking",
    summary:
      "For central government departments (railways, passports, EPFO, post offices, central banks, NHAI, CBIC), CPGRAMS provides a tracked ticket directly to the ministry's nodal officer.",
    portal: { label: "pgportal.gov.in", url: "https://pgportal.gov.in" },
  },
  {
    title: "Free Speech & Responsible Feedback",
    badge: "Article 19(1)(a)",
    summary:
      "Citizens may honestly review public services and performance in good faith. Always avoid posting private phone numbers, Aadhaar IDs, slurs, or unverified criminal accusations presented as fact.",
    portal: { label: "Read KursiMeter Guidelines", url: "/guidelines" },
  },
];

export default function RightsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#c2410c] dark:bg-orange-500/20 dark:text-orange-300">
        <Scale className="h-3.5 w-3.5" />
        Citizen Charter
      </div>
      <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#171614] sm:text-4xl dark:text-white">
        Know Your Rights
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-stone-600 dark:text-stone-300">
        Practical legal tools every Indian citizen has when a government desk stalls, delays,
        or refuses routine public service. *(Informational summary — not legal advice.)*
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {RIGHTS.map((r) => {
          const isExternal = r.portal.url.startsWith("http");
          return (
            <article
              key={r.title}
              className="flex flex-col rounded-2xl border border-[#e6dfd3] bg-white p-5 shadow-xs dark:border-[#2d2e29] dark:bg-[#1a1b18]"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#171614] dark:text-white">
                  {r.title}
                </h2>
                <span className="shrink-0 rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300">
                  {r.badge}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                {r.summary}
              </p>
              <div className="mt-auto pt-4">
                {isExternal ? (
                  <a
                    href={r.portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#d9480f] hover:underline"
                  >
                    {r.portal.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <Link
                    href={r.portal.url}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0f766e] hover:underline dark:text-teal-400"
                  >
                    {r.portal.label} →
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
