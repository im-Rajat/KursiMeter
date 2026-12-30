"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, GitCompareArrows, Home, PlusCircle } from "lucide-react";
import { useApp } from "./AppProvider";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { compareList, openSuggest, dict } = useApp();

  // Hide on /profile/[slug] so the sticky "Rate This Chair" bar takes the bottom slot cleanly
  if (pathname.startsWith("/profile/")) return null;

  const isExplore = pathname === "/" || pathname.startsWith("/state/") || pathname.startsWith("/area/");
  const isCompare = pathname.startsWith("/compare");
  const isWho = pathname.startsWith("/who");

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e4ddd1] bg-[#f6f2ea]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden dark:border-[#2a2b26] dark:bg-[#111210]/95"
    >
      <div className="grid grid-cols-4 px-1 py-1.5">
        <Link
          href="/"
          className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
            isExplore
              ? "text-[#d9480f]"
              : "text-stone-500 hover:text-[#171614] dark:text-stone-400"
          }`}
        >
          <Home className="h-4.5 w-4.5" />
          <span>{dict.nav.explore}</span>
        </Link>

        <Link
          href="/compare"
          className={`relative flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
            isCompare
              ? "text-[#d9480f]"
              : "text-stone-500 hover:text-[#171614] dark:text-stone-400"
          }`}
        >
          <GitCompareArrows className="h-4.5 w-4.5" />
          <span>
            {dict.nav.compare}
            {compareList.length > 0 ? ` (${compareList.length})` : ""}
          </span>
        </Link>

        <Link
          href="/who"
          className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
            isWho
              ? "text-[#d9480f]"
              : "text-stone-500 hover:text-[#171614] dark:text-stone-400"
          }`}
        >
          <Compass className="h-4.5 w-4.5" />
          <span>{dict.nav.roles}</span>
        </Link>

        <button
          type="button"
          onClick={() => openSuggest()}
          className="flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-stone-500 transition hover:text-[#d9480f] dark:text-stone-400"
        >
          <PlusCircle className="h-4.5 w-4.5 text-[#d9480f]" />
          <span>Add</span>
        </button>
      </div>
    </nav>
  );
}
