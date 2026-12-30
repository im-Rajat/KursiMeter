"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Plus, Sun, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { APP_NAME } from "@/lib/constants";

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, lang, toggleLang, dict, compareList, openSuggest } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: dict.nav.explore },
    { href: "/compare", label: dict.nav.compare },
    { href: "/who", label: dict.nav.roles },
    { href: "/rights", label: dict.nav.rights },
    { href: "/guides", label: dict.nav.guides },
    { href: "/hierarchy", label: dict.nav.structure },
    { href: "/elections", label: dict.nav.elections },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4ddd1] bg-[#f6f2ea]/95 backdrop-blur-md dark:border-[#2a2b26] dark:bg-[#111210]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Custom KursiMeter Brand Mark */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5 group outline-none">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            className="shrink-0"
            aria-hidden="true"
          >
            <rect width="36" height="36" rx="10" fill="#171614" />
            <path
              d="M8 23 A10 10 0 0 1 28 23"
              fill="none"
              stroke="#57534e"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <path
              d="M8 23 A10 10 0 0 1 23 14.3"
              fill="none"
              stroke="#f97316"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="18"
              y1="23"
              x2="23.5"
              y2="15"
              stroke="#f6f2ea"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="18" cy="23" r="2.2" fill="#f6f2ea" />
          </svg>
          <div className="leading-none">
            <span className="font-display text-xl font-bold tracking-tight text-[#171614] dark:text-[#f5f3ee]">
              {APP_NAME}
            </span>
            <span className="hidden pl-1.5 text-[10px] font-bold uppercase tracking-widest text-[#d9480f] sm:inline">
              IN
            </span>
          </div>
        </Link>

        {/* Editorial Underline Navigation (NO pill capsule!) */}
        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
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
                className={`relative py-5 text-sm font-semibold transition-colors ${
                  active
                    ? "text-[#171614] dark:text-white"
                    : "text-stone-500 hover:text-[#171614] dark:text-stone-400 dark:hover:text-white"
                }`}
              >
                {label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-t-full bg-[#d9480f]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            aria-label="Toggle English or Hindi"
            title={lang === "en" ? "Switch to Hindi" : "Switch to English"}
            className="flex h-9 items-center justify-center rounded-xl border border-[#dcd4c6] bg-white px-2.5 text-[11px] font-extrabold text-stone-700 transition hover:border-[#d9480f] hover:text-[#d9480f] dark:border-stone-700 dark:bg-[#1e1f1b] dark:text-stone-200"
          >
            {lang === "en" ? "हिन्दी" : "EN"}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dcd4c6] bg-white text-stone-700 transition hover:border-stone-400 dark:border-stone-700 dark:bg-[#1e1f1b] dark:text-amber-300"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => openSuggest()}
            className="hidden items-center gap-1.5 rounded-xl bg-[#d9480f] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#c2410c] sm:flex"
          >
            <Plus className="h-3.5 w-3.5" />
            {dict.nav.addChair}
          </button>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#dcd4c6] bg-white text-stone-700 md:hidden dark:border-stone-700 dark:bg-[#1e1f1b] dark:text-stone-200"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#e4ddd1] bg-[#f6f2ea] px-4 py-3 md:hidden dark:border-stone-800 dark:bg-[#151613]">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                    active
                      ? "bg-[#171614] text-white dark:bg-[#d9480f]"
                      : "text-stone-700 hover:bg-white dark:text-stone-200 dark:hover:bg-stone-800"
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
              className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#d9480f] px-4 py-2.5 text-sm font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Chair / Report Transfer
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
