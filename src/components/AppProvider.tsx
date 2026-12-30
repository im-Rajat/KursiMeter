"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MAX_COMPARE_ITEMS } from "@/lib/constants";
import { DICT, type Dictionary, type Lang } from "@/lib/i18n";
import type { SubmissionType } from "@/lib/types";

export interface CompareEntry {
  slug: string;
  title: string;
  roleCategory: string;
}

interface AppContextValue {
  theme: "light" | "dark";
  toggleTheme: () => void;
  lang: Lang;
  toggleLang: () => void;
  dict: Dictionary;
  compareList: CompareEntry[];
  toggleCompare: (entry: CompareEntry) => boolean;
  removeCompare: (slug: string) => void;
  clearCompare: () => void;
  isComparing: (slug: string) => boolean;
  suggestOpen: boolean;
  suggestDefaults: { requestType?: SubmissionType; title?: string; state?: string; district?: string };
  openSuggest: (defaults?: {
    requestType?: SubmissionType;
    title?: string;
    state?: string;
    district?: string;
  }) => void;
  closeSuggest: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [lang, setLang] = useState<Lang>("en");
  const [compareList, setCompareList] = useState<CompareEntry[]>([]);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestDefaults, setSuggestDefaults] = useState<{
    requestType?: SubmissionType;
    title?: string;
    state?: string;
    district?: string;
  }>({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("km_theme");
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
      const savedLang = localStorage.getItem("km_lang");
      if (savedLang === "hi" || savedLang === "en") {
        setLang(savedLang);
      }
      const savedCompare = localStorage.getItem("km_compare");
      if (savedCompare) {
        const parsed = JSON.parse(savedCompare) as CompareEntry[];
        if (Array.isArray(parsed)) setCompareList(parsed.slice(0, MAX_COMPARE_ITEMS));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("km_compare", JSON.stringify(compareList));
    } catch {
      // ignore storage errors
    }
  }, [compareList]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("km_theme", next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleLang = () => {
    setLang((prev) => {
      const next: Lang = prev === "en" ? "hi" : "en";
      try {
        localStorage.setItem("km_lang", next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const isComparing = (slug: string) => compareList.some((c) => c.slug === slug);

  const toggleCompare = (entry: CompareEntry) => {
    if (isComparing(entry.slug)) {
      setCompareList((prev) => prev.filter((c) => c.slug !== entry.slug));
      return false;
    }
    if (compareList.length >= MAX_COMPARE_ITEMS) {
      showToast(`Compare tray is full (${MAX_COMPARE_ITEMS}/${MAX_COMPARE_ITEMS}). Remove one first.`);
      return false;
    }
    setCompareList((prev) => [...prev, entry]);
    showToast(`Added to compare (${compareList.length + 1}/${MAX_COMPARE_ITEMS})`);
    return true;
  };

  const removeCompare = (slug: string) => {
    setCompareList((prev) => prev.filter((c) => c.slug !== slug));
  };

  const clearCompare = () => setCompareList([]);

  const openSuggest = (defaults?: {
    requestType?: SubmissionType;
    title?: string;
    state?: string;
    district?: string;
  }) => {
    setSuggestDefaults(defaults ?? {});
    setSuggestOpen(true);
  };

  const closeSuggest = () => setSuggestOpen(false);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        lang,
        toggleLang,
        dict: DICT[lang],
        compareList,
        toggleCompare,
        removeCompare,
        clearCompare,
        isComparing,
        suggestOpen,
        suggestDefaults,
        openSuggest,
        closeSuggest,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xl dark:bg-amber-400 dark:text-slate-950"
        >
          {toast}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
