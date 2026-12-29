"use client";

import React from "react";
import {
  Building2,
  Landmark,
  ReceiptIndianRupee,
  Shield,
  ShieldAlert,
} from "lucide-react";
import type { EntityType, RoleCategory } from "@/lib/types";

interface AvatarBadgeProps {
  title: string;
  entityType: EntityType;
  roleCategory: RoleCategory;
  size?: "sm" | "md" | "lg";
}

// Tasteful editorial palette — deterministic per name so "RG" always gets the same color
const PALETTES = [
  "bg-[#d9480f] text-white",     // vermilion
  "bg-[#0f766e] text-white",     // forest teal
  "bg-[#171614] text-[#f6f2ea]", // ink black
  "bg-[#1d4ed8] text-white",     // deep cobalt
  "bg-[#15803d] text-white",     // deep forest
  "bg-[#9a3412] text-white",     // terracotta
  "bg-[#3730a3] text-white",     // indigo ink
  "bg-[#6b21a8] text-white",     // plum
  "bg-[#0369a1] text-white",     // slate ocean
  "bg-[#a16207] text-white",     // deep ochre
];

export function getInitials(title: string): string {
  const cleaned = title
    .replace(/\(Demo\)/gi, "")
    .replace(/\b(Shri|Smt|Dr|Prof|Adv|Mr|Mrs|Ms)\.?\s+/gi, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return "KM";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

function hashColorIndex(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h % PALETTES.length;
}

export function AvatarBadge({
  title,
  entityType,
  roleCategory,
  size = "md",
}: AvatarBadgeProps) {
  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "lg"
        ? "h-14 w-14 text-lg"
        : "h-11 w-11 text-sm";

  const iconClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-6 w-6" : "h-5 w-5";

  if (entityType === "office") {
    const officeStyle =
      roleCategory === "DM"
        ? "bg-teal-700 text-white"
        : roleCategory === "GST"
          ? "bg-cyan-700 text-white"
          : roleCategory === "POLICE"
            ? "bg-sky-800 text-white"
            : roleCategory === "MUNICIPAL"
              ? "bg-emerald-700 text-white"
              : "bg-stone-700 text-white";

    const Icon =
      roleCategory === "DM"
        ? Shield
        : roleCategory === "GST"
          ? ReceiptIndianRupee
          : roleCategory === "POLICE"
            ? ShieldAlert
            : roleCategory === "MUNICIPAL"
              ? Building2
              : Landmark;

    return (
      <div
        className={`flex shrink-0 items-center justify-center rounded-full shadow-xs ring-2 ring-white dark:ring-[#1a1b18] ${sizeClass} ${officeStyle}`}
        aria-hidden="true"
      >
        <Icon className={iconClass} />
      </div>
    );
  }

  const initials = getInitials(title);
  const colorClass = PALETTES[hashColorIndex(title)];

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight shadow-xs ring-2 ring-white select-none dark:ring-[#1a1b18] ${sizeClass} ${colorClass}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}
