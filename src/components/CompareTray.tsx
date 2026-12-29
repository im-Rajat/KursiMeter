"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { MAX_COMPARE_ITEMS } from "@/lib/constants";

export function CompareTray() {
  const pathname = usePathname();
  const { compareList, removeCompare, clearCompare } = useApp();

  if (compareList.length === 0 || pathname === "/compare") return null;

  const query = compareList.map((c) => c.slug).join(",");

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-slate-700 bg-[#0b1a2e]/95 px-4 py-3 text-white shadow-2xl backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
            <GitCompareArrows className="h-4 w-4" />
            Compare ({compareList.length}/{MAX_COMPARE_ITEMS})
          </span>
          {compareList.map((item) => (
            <span
              key={item.slug}
              className="inline-flex max-w-[170px] items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white"
            >
              <span className="truncate">{item.title.replace(" (Demo)", "")}</span>
              <button
                type="button"
                aria-label={`Remove ${item.title}`}
                onClick={() => removeCompare(item.slug)}
                className="rounded-full p-0.5 text-slate-300 hover:bg-white/20 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="text-xs font-semibold text-slate-300 hover:text-white"
          >
            Clear
          </button>
          <Link
            href={`/compare?slugs=${encodeURIComponent(query)}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            Compare
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
