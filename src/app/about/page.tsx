import React from "react";

export const metadata = {
  title: "About & Terms of Use",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#171614] dark:text-white">
        About KursiMeter
      </h1>
      <div className="mt-5 space-y-4 rounded-2xl border border-[#e6dfd3] bg-white p-6 text-sm leading-relaxed text-stone-600 dark:border-[#2d2e29] dark:bg-[#1a1b18] dark:text-stone-300">
        <p>
          <strong>KursiMeter</strong> is an independent, non-partisan civic transparency
          platform built to help Indian citizens find who is responsible for everyday public
          issues and share structured <strong>0.0–5.0</strong> service feedback across{" "}
          <strong>8,463+ chairs</strong> — from MPs and MLAs to DM/Collector, GST, Police,
          and Municipal offices.
        </p>
        <p>
          <strong>Data Sources &amp; Attribution:</strong> Official records cite Digital
          Sansad, Election Commission of India / MyNeta Form 26 affidavits, and Wikidata
          (CC0). Initial seed records were adapted from the MIT-licensed{" "}
          <a
            href="https://github.com/ForPublicOrg/rankyourpolitician"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#d9480f] underline"
          >
            ForPublicOrg/rankyourpolitician
          </a>{" "}
          project and{" "}
          <a
            href="https://github.com/sab99r/Indian-States-And-Districts"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#d9480f] underline"
          >
            Indian-States-And-Districts
          </a>
          .
        </p>
        <h2 id="terms" className="pt-3 font-display text-xl font-bold text-[#171614] dark:text-white">
          Terms of Use
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed">
          <li>
            Citizen ratings reflect individual subjective service experiences — not official
            government evaluations, legal findings, or election endorsements.
          </li>
          <li>
            Do not post defamatory allegations stated as unverified fact, slurs, phone
            numbers, Aadhaar/PAN numbers, or personal residential addresses.
          </li>
          <li>
            One active vote per voter per chair. Automated spam, bot submissions, and
            coordinated brigading attempts are blocked or removed.
          </li>
          <li>
            Pending court cases cited from election affidavits are strictly informational,
            do not indicate guilt, and are never factored into any score.
          </li>
        </ul>
      </div>
    </div>
  );
}
