"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Activity } from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import type { RoleCategory } from "@/lib/types";

interface ActivityItem {
  id: string;
  overallScore: number;
  updatedAt: string;
  topTag: string | null;
  slug: string;
  title: string;
  roleCategory: string;
  district: string;
  state: string;
}

function timeAgo(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function LiveActivityStrip() {
  const [items, setItems] = useState<ActivityItem[]>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/activity")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: ActivityItem[] }) => {
        if (active && Array.isArray(d.items) && d.items.length > 0) {
          setItems(d.items);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Honest: stay hidden when there are no real published votes yet
  if (items.length === 0) return null;

  return (
    <section className="mt-4 w-full min-w-0 max-w-full overflow-hidden rounded-xl border border-[#e6dfd3] bg-white px-3.5 py-2.5 dark:border-[#2d2e29] dark:bg-[#1a1b18]">
      <div className="flex items-center gap-3 overflow-x-auto">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
          <Activity className="h-3 w-3" />
          Live Votes
        </span>
        <div className="flex items-center gap-3">
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/profile/${item.slug}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#faf8f4] px-2.5 py-1 text-[11px] font-semibold text-stone-700 transition hover:bg-orange-50 hover:text-[#d9480f] dark:bg-[#141512] dark:text-stone-300"
            >
              <span className="font-bold text-[#171614] dark:text-white">
                {item.overallScore.toFixed(1)}/5
              </span>
              <span className="max-w-[160px] truncate">{item.title}</span>
              <span className="text-[10px] text-stone-400">
                {ROLE_META[item.roleCategory as RoleCategory]?.shortLabel ?? item.roleCategory} ·{" "}
                {timeAgo(item.updatedAt)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
