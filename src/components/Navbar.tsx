"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gauge,
  Globe,
  Menu,
  Moon,
  Plus,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { APP_NAME, APP_TAGLINE, SUPPORTED_LANGUAGES } from "@/lib/constants";

const NAV_LINKS = [
  { href: "/", label: "Directory" },
  { href: "/compare", label: "Compare" },
  { href: "/who", label: "Who Does What?" },
  { href: "/guidelines", label: "Guidelines" },
  { href: "/moderation", label: "Moderation" },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, compareList, openSuggest } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0d1522]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0b1a2e] text-amber-400 shadow-sm transition-transform group-hover:scale-105 dark:bg-amber-400 dark:text-slate-950">
            <Gauge className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              {APP_NAME}
            </div>
            <div className="hidden text-[11px] font-medium text-slate-500 sm:block dark:text-slate-400">
              {APP_TAGLINE}
            </div>
          </div>
        </Link>

        {/* Desktop Pill Nav */}
        <nav className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1 lg:flex dark:border-slate-700/80 dark:bg-slate-900/80">
          {NAV_LINKS.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/profile/")
                : pathname.startsWith(item.href);
            const label =
              item.href === "/compare" && compareList.length > 0
                ? `${item.label} (${compareList.length})`
                : item.label;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#0b1a2e] text-white shadow-sm dark:bg-amber-400 dark:text-slate-950"
                    : "text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language dropdown */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Globe className="h-3.5 w-3.5 text-slate-500" />
              English
            </button>
            {langOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setLangOpen(false)}
                />
                <div className="absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                  <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Languages (Phase 3 i18n)
                  </div>
                  <div className="grid max-h-64 grid-cols-2 gap-1 overflow-y-auto">
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => setLangOpen(false)}
                        className={`rounded-lg px-2 py-1.5 text-left text-xs ${
                          l.live
                            ? "bg-amber-50 font-bold text-amber-900 dark:bg-amber-500/20 dark:text-amber-300"
                            : "text-slate-500 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-800"
                        }`}
                      >
                        <div>{l.native}</div>
                        <div className="text-[10px] opacity-70">
                          {l.live ? "Active" : "Soon"}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Suggest CTA */}
          <button
            type="button"
            onClick={() => openSuggest()}
            className="hidden items-center gap-1.5 rounded-full bg-[#0b1a2e] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800 sm:flex dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
          >
            <Plus className="h-3.5 w-3.5" />
            Suggest Official
          </button>

          {/* Mobile Menu Button */}
          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden dark:border-slate-800 dark:bg-[#0d1522]">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-[#0b1a2e] text-white dark:bg-amber-400 dark:text-slate-950"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.href === "/compare" && compareList.length > 0
                    ? `${item.label} (${compareList.length})`
                    : item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openSuggest();
              }}
              className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-slate-950"
            >
              <Plus className="h-4 w-4" />
              Suggest Official / Report Transfer
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
