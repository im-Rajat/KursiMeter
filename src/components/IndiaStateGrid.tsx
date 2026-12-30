"use client";

import React from "react";
import Link from "next/link";
import { useApp } from "./AppProvider";

// Approximate geographic 10x10 editorial tile-cartogram of India (all 36 States & UTs)
// Zero external map APIs, crisp on mobile & dark mode!
const INDIA_TILES: Array<{
  code: string;
  abbr: string;
  name: string;
  row: number;
  col: number;
  isUT?: boolean;
}> = [
  { code: "la", abbr: "LA", name: "Ladakh", row: 1, col: 4, isUT: true },
  { code: "jk", abbr: "JK", name: "Jammu & Kashmir", row: 2, col: 3 },
  { code: "hp", abbr: "HP", name: "Himachal Pradesh", row: 2, col: 4 },
  { code: "pb", abbr: "PB", name: "Punjab", row: 3, col: 3 },
  { code: "ch", abbr: "CH", name: "Chandigarh", row: 3, col: 4, isUT: true },
  { code: "uk", abbr: "UK", name: "Uttarakhand", row: 3, col: 5 },
  { code: "hr", abbr: "HR", name: "Haryana", row: 4, col: 3 },
  { code: "dl", abbr: "DL", name: "Delhi", row: 4, col: 4, isUT: true },
  { code: "up", abbr: "UP", name: "Uttar Pradesh", row: 4, col: 5 },
  { code: "sk", abbr: "SK", name: "Sikkim", row: 4, col: 7 },
  { code: "ar", abbr: "AR", name: "Arunachal Pradesh", row: 4, col: 9 },
  { code: "rj", abbr: "RJ", name: "Rajasthan", row: 5, col: 2 },
  { code: "mp", abbr: "MP", name: "Madhya Pradesh", row: 5, col: 4 },
  { code: "br", abbr: "BR", name: "Bihar", row: 5, col: 6 },
  { code: "as", abbr: "AS", name: "Assam", row: 5, col: 8 },
  { code: "nl", abbr: "NL", name: "Nagaland", row: 5, col: 9 },
  { code: "gj", abbr: "GJ", name: "Gujarat", row: 6, col: 2 },
  { code: "cg", abbr: "CG", name: "Chhattisgarh", row: 6, col: 5 },
  { code: "jh", abbr: "JH", name: "Jharkhand", row: 6, col: 6 },
  { code: "wb", abbr: "WB", name: "West Bengal", row: 6, col: 7 },
  { code: "ml", abbr: "ML", name: "Meghalaya", row: 6, col: 8 },
  { code: "mn", abbr: "MN", name: "Manipur", row: 6, col: 9 },
  { code: "dn", abbr: "DD", name: "Dadra & Nagar Haveli and Daman & Diu", row: 7, col: 2, isUT: true },
  { code: "mh", abbr: "MH", name: "Maharashtra", row: 7, col: 3 },
  { code: "tg", abbr: "TG", name: "Telangana", row: 7, col: 4 },
  { code: "od", abbr: "OD", name: "Odisha", row: 7, col: 6 },
  { code: "tr", abbr: "TR", name: "Tripura", row: 7, col: 8 },
  { code: "mz", abbr: "MZ", name: "Mizoram", row: 7, col: 9 },
  { code: "ga", abbr: "GA", name: "Goa", row: 8, col: 2 },
  { code: "ka", abbr: "KA", name: "Karnataka", row: 8, col: 3 },
  { code: "ap", abbr: "AP", name: "Andhra Pradesh", row: 8, col: 4 },
  { code: "py", abbr: "PY", name: "Puducherry", row: 9, col: 5, isUT: true },
  { code: "ld", abbr: "LD", name: "Lakshadweep", row: 9, col: 2, isUT: true },
  { code: "kl", abbr: "KL", name: "Kerala", row: 9, col: 3 },
  { code: "tn", abbr: "TN", name: "Tamil Nadu", row: 9, col: 4 },
  { code: "an", abbr: "AN", name: "Andaman & Nicobar Islands", row: 9, col: 8, isUT: true },
];

export function IndiaStateGrid() {
  const { dict } = useApp();

  return (
    <section className="mt-10 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-[#e6dfd3] bg-white p-5 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-bold text-[#171614] dark:text-white">
            {dict.states.title}
          </h3>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
            {dict.states.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-stone-400">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#faf8f4] ring-1 ring-[#dfd8ca] dark:bg-[#141512] dark:ring-stone-700" />
            State
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-teal-50 ring-1 ring-teal-300 dark:bg-teal-950/60 dark:ring-teal-700" />
            UT
          </span>
        </div>
      </div>

      {/* Desktop Geographic Tile Map */}
      <div className="mt-4 hidden overflow-x-auto pb-1 sm:block">
        <div
          className="mx-auto grid max-w-2xl gap-1.5"
          style={{
            gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
            gridTemplateRows: "repeat(9, minmax(0, 1fr))",
          }}
        >
          {INDIA_TILES.map((t) => (
            <Link
              key={t.code}
              href={`/state/${t.code}`}
              title={t.name}
              style={{ gridRowStart: t.row, gridColumnStart: t.col }}
              className={`group flex h-11 flex-col items-center justify-center rounded-lg border text-center transition hover:-translate-y-0.5 hover:border-[#d9480f] hover:bg-[#d9480f] hover:text-white ${
                t.isUT
                  ? "border-teal-200 bg-teal-50/70 text-teal-900 dark:border-teal-700/60 dark:bg-teal-950/40 dark:text-teal-200"
                  : "border-[#e0d8cb] bg-[#faf8f4] text-[#171614] dark:border-stone-700 dark:bg-[#141512] dark:text-stone-200"
              }`}
            >
              <span className="text-xs font-extrabold tracking-wide">{t.abbr}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Compact horizontal swipe row on mobile; wrapped grid on desktop (SEO links intact!) */}
      <div className="mt-4 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 text-xs font-semibold sm:flex-wrap sm:overflow-visible sm:pb-0">
        {INDIA_TILES.map((t) => (
          <Link
            key={`pill-${t.code}`}
            href={`/state/${t.code}`}
            className="shrink-0 rounded-lg border border-[#e6dfd3] bg-[#faf8f4] px-2.5 py-1.5 text-stone-700 transition hover:border-[#d9480f] hover:text-[#d9480f] sm:py-1 dark:border-stone-700 dark:bg-[#141512] dark:text-stone-300"
          >
            {t.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
