import React from "react";
import { Lock } from "lucide-react";

export const metadata = {
  title: "Privacy Policy (DPDP Act 2023)",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-bold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
        <Lock className="h-3.5 w-3.5" />
        DPDP Act 2023-Aligned
      </div>
      <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        Privacy Policy
      </h1>
      <div className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 shadow-xs dark:border-slate-800 dark:bg-[#111a2b] dark:text-slate-300">
        <p>
          <strong>No account required:</strong> You can browse, search, compare, and submit
          ratings on KursiMeter without providing your name, phone number, email, or Aadhaar.
        </p>
        <p>
          <strong>No raw IP storage:</strong> To prevent duplicate spam votes, our server
          stores only a one-way salted SHA-256 hash combining an anonymous HttpOnly cookie
          token and a coarsened network prefix. Raw IP addresses are never written to disk
          or database.
        </p>
        <p>
          <strong>User-generated text safety:</strong> Automated filters reject phone
          numbers, email addresses, and Aadhaar-like 12-digit numbers inside public feedback
          notes. Please do not post personally identifiable data about yourself or others.
        </p>
        <p>
          <strong>Theme &amp; Compare tray:</strong> Dark/light preference and your Compare
          list stay locally inside your browser&apos;s <code>localStorage</code>.
        </p>
      </div>
    </div>
  );
}
