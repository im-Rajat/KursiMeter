"use client";

import React, { useState } from "react";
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
  photoUrl?: string | null;
}

const PALETTES = [
  "bg-[#d9480f] text-white",
  "bg-[#0f766e] text-white",
  "bg-[#171614] text-[#f6f2ea]",
  "bg-[#1d4ed8] text-white",
  "bg-[#15803d] text-white",
  "bg-[#9a3412] text-white",
  "bg-[#3730a3] text-white",
  "bg-[#6b21a8] text-white",
  "bg-[#0369a1] text-white",
  "bg-[#a16207] text-white",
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
  photoUrl,
}: AvatarBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "lg"
        ? "h-16 w-16 text-xl"
        : "h-11 w-11 text-sm";

  const iconClass = size === "sm" ? "h-4 w-4" : size === "lg" ? "h-7 w-7" : "h-5 w-5";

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

  // Show real CC-licensed Wikimedia portrait when available, with seamless fallback to RG/NM initials!
  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`shrink-0 rounded-full object-cover object-top shadow-xs ring-2 ring-white dark:ring-[#1a1b18] ${sizeClass}`}
      />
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
