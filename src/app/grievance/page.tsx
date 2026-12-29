import React from "react";
import { MailCheck } from "lucide-react";

export const metadata = {
  title: "Right of Reply & Grievance",
};

export default function GrievancePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-300">
        <MailCheck className="h-3.5 w-3.5" />
        IT Rules 2021-Aligned Notice &amp; Takedown
      </div>
      <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Official Right of Reply &amp; Grievance Redressal
      </h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-xs dark:border-slate-800 dark:bg-[#111a2b] dark:text-slate-300">
        <p>
          <strong>For Elected Representatives &amp; Public Offices:</strong> Verified
          offices (via official <code>.gov.in</code> or <code>.nic.in</code> channels) may
          submit an <strong>Official Clarification</strong> to be displayed transparently
          alongside citizen ratings on their profile.
        </p>
        <p>
          <strong>For Factual Corrections or Takedowns:</strong> If any profile contains an
          outdated tenure/transfer, factual error, doxxing, or defamatory accusation stated
          as unverified fact, use the <strong>Flag/Report</strong> button on the review or
          submit a <strong>Correction / Transfer Update</strong> via the{" "}
          <strong>Suggest Official</strong> button in the header.
        </p>
        <p>
          <strong>Target Response SLA (once live):</strong> Acknowledgement within 24 hours
          and review resolution within 15 days.
        </p>
      </div>
    </div>
  );
}
