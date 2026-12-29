"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { ROLE_META } from "@/lib/constants";
import type { RoleCategory, SubmissionType } from "@/lib/types";

export function SuggestModal() {
  const { suggestOpen, suggestDefaults, closeSuggest, showToast } = useApp();
  const [requestType, setRequestType] = useState<SubmissionType>("new_profile");
  const [title, setTitle] = useState("");
  const [roleCategory, setRoleCategory] = useState<RoleCategory>("MLA");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [pinCodes, setPinCodes] = useState("");
  const [partyOrDept, setPartyOrDept] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (suggestOpen) {
      setRequestType(suggestDefaults.requestType ?? "new_profile");
      setTitle(suggestDefaults.title ?? "");
      setState(suggestDefaults.state ?? "");
      setDistrict(suggestDefaults.district ?? "");
      setError(null);
      setDone(false);
    }
  }, [suggestOpen, suggestDefaults]);

  if (!suggestOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType,
          title,
          roleCategory,
          state,
          district,
          jurisdiction,
          pinCodes,
          partyOrDept,
          sourceUrl,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit suggestion.");
        return;
      }
      setDone(true);
      showToast("Submission queued for moderation!");
    } catch {
      setError("Network error while submitting.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-[#111a2b]">
        <button
          type="button"
          onClick={closeSuggest}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        {done ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
            <h3 className="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
              Queued for Verification
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
              Thanks! Your submission is saved in the moderation queue for source
              verification before going live.
            </p>
            <button
              type="button"
              onClick={closeSuggest}
              className="mt-5 rounded-full bg-[#0b1a2e] px-5 py-2 text-sm font-bold text-white dark:bg-amber-400 dark:text-slate-950"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Suggest Official or Report Transfer
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Help keep KursiMeter accurate. All entries are reviewed before publication.
            </p>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5 text-sm">
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                {(
                  [
                    ["new_profile", "New Profile"],
                    ["transfer_update", "Transfer Update"],
                    ["correction", "Correction"],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRequestType(val)}
                    className={`rounded-lg px-2 py-1.5 text-xs font-bold transition ${
                      requestType === val
                        ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-amber-300"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Full Name / Office Title *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., GST Ward Office, Sector 18 Noida"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Role Category *
                  </label>
                  <select
                    value={roleCategory}
                    onChange={(e) => setRoleCategory(e.target.value as RoleCategory)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  >
                    {Object.entries(ROLE_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    6-Digit PIN Codes
                  </label>
                  <input
                    value={pinCodes}
                    onChange={(e) => setPinCodes(e.target.value)}
                    placeholder="201301, 201303"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    State / UT *
                  </label>
                  <input
                    required
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="Uttar Pradesh"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    District *
                  </label>
                  <input
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="Gautam Buddha Nagar"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Constituency / Jurisdiction *
                  </label>
                  <input
                    required
                    value={jurisdiction}
                    onChange={(e) => setJurisdiction(e.target.value)}
                    placeholder="District-wide / Ward 12"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Party or Department
                  </label>
                  <input
                    value={partyOrDept}
                    onChange={(e) => setPartyOrDept(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Official Source URL (Optional, .gov.in / .nic.in preferred)
                </label>
                <input
                  type="url"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://example.nic.in"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Additional Note
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Transfer effective date or helpful context..."
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/10 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeSuggest}
                  className="rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#0b1a2e] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-amber-400 dark:text-slate-950"
                >
                  {submitting ? "Submitting..." : "Submit for Review"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
