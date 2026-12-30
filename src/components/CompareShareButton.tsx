"use client";

import React, { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { ROLE_META } from "@/lib/constants";
import { nativeShareOrCopy } from "@/lib/share";
import type { ProfileSummary } from "@/lib/types";
import { useApp } from "./AppProvider";

export function CompareShareButton({ profiles }: { profiles: ProfileSummary[] }) {
  const { showToast } = useApp();
  const [busy, setBusy] = useState(false);

  if (profiles.length < 2) return null;

  async function downloadPng() {
    setBusy(true);
    try {
      const w = 1200;
      const h = 630;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Warm editorial background
      ctx.fillStyle = "#f6f2ea";
      ctx.fillRect(0, 0, w, h);

      // Top dark banner
      ctx.fillStyle = "#171614";
      ctx.fillRect(0, 0, w, 92);

      ctx.fillStyle = "#f97316";
      ctx.font = "bold 22px system-ui, sans-serif";
      ctx.fillText("KURSIMETER.IN  ·  SIDE-BY-SIDE COMPARISON", 48, 55);

      // Draw columns for 2 or 3 profiles
      const cols = profiles.length;
      const pad = 48;
      const gap = 24;
      const cardW = (w - pad * 2 - gap * (cols - 1)) / cols;
      const cardY = 124;
      const cardH = 420;

      profiles.forEach((p, idx) => {
        const x = pad + idx * (cardW + gap);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#171614";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x, cardY, cardW, cardH, 20);
        ctx.fill();
        ctx.stroke();

        // Role badge
        ctx.fillStyle = p.entityType === "office" ? "#0f766e" : "#d9480f";
        ctx.font = "bold 16px system-ui, sans-serif";
        const roleLabel = (ROLE_META[p.roleCategory]?.shortLabel ?? p.roleCategory).toUpperCase();
        ctx.fillText(roleLabel, x + 26, cardY + 44);

        // Title (wrap up to 2 lines)
        ctx.fillStyle = "#171614";
        ctx.font = "bold 26px Georgia, serif";
        const words = p.title.split(" ");
        let line1 = "";
        let line2 = "";
        for (const wd of words) {
          const test = line1 ? `${line1} ${wd}` : wd;
          if (ctx.measureText(test).width < cardW - 52) line1 = test;
          else if (!line2) line2 = wd;
          else line2 += ` ${wd}`;
        }
        ctx.fillText(line1, x + 26, cardY + 86);
        if (line2) ctx.fillText(line2.slice(0, 26), x + 26, cardY + 118);

        // Location
        ctx.fillStyle = "#78716c";
        ctx.font = "500 16px system-ui, sans-serif";
        ctx.fillText(`${p.district}, ${p.state}`.slice(0, 34), x + 26, cardY + 150);

        // Divider
        ctx.strokeStyle = "#efe9de";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 26, cardY + 172);
        ctx.lineTo(x + cardW - 26, cardY + 172);
        ctx.stroke();

        // Citizen Meter Score
        ctx.fillStyle = "#78716c";
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.fillText("CITIZEN METER (0–5)", x + 26, cardY + 210);

        ctx.fillStyle = p.stats.bayesianScore !== null ? "#d9480f" : "#a8a29e";
        ctx.font = "bold 54px system-ui, sans-serif";
        ctx.fillText(
          p.stats.bayesianScore !== null ? `${p.stats.bayesianScore.toFixed(1)}/5` : "--/5",
          x + 26,
          cardY + 270
        );

        ctx.fillStyle = "#57534e";
        ctx.font = "600 15px system-ui, sans-serif";
        ctx.fillText(
          p.stats.ratingCount > 0 ? `${p.stats.ratingCount} citizen votes` : "Unrated yet",
          x + 26,
          cardY + 298
        );

        // Official Record Percentile (separate axis)
        ctx.fillStyle = "#0f766e";
        ctx.font = "bold 14px system-ui, sans-serif";
        ctx.fillText("OFFICIAL RECORD", x + 26, cardY + 344);

        ctx.fillStyle = "#171614";
        ctx.font = "bold 24px system-ui, sans-serif";
        ctx.fillText(
          p.officialRecord.percentile !== null
            ? `Top ${Math.max(1, 100 - p.officialRecord.percentile)}% in cohort`
            : "Public office / N/A",
          x + 26,
          cardY + 378
        );
      });

      // Footer
      ctx.fillStyle = "#57534e";
      ctx.font = "600 16px system-ui, sans-serif";
      ctx.fillText(
        "Citizen opinions are separate from verified official records · Rate yours at kursimeter.vercel.app",
        48,
        590
      );

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `kursimeter-compare-${profiles.map((p) => p.slug.slice(0, 12)).join("-vs-")}.png`;
      a.click();
      showToast("Comparison card PNG downloaded!");
    } catch {
      showToast("Could not generate PNG card.");
    } finally {
      setBusy(false);
    }
  }

  const shareText = `Compare ${profiles.map((p) => p.title).join(" vs ")} on KursiMeter (Official Record + 0–5 Citizen Meter):`;
  const shareUrl =
    typeof window !== "undefined"
      ? window.location.href
      : "https://kursimeter.vercel.app/compare";

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={downloadPng}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#171614] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#d9480f] disabled:opacity-60 dark:bg-[#d9480f]"
      >
        <Download className="h-3.5 w-3.5" />
        {busy ? "Creating PNG..." : "Download PNG"}
      </button>
      <button
        type="button"
        onClick={async () => {
          const res = await nativeShareOrCopy({
            title: "Compare on KursiMeter",
            text: shareText,
            url: shareUrl,
          });
          if (res === "copied") showToast("Comparison link copied!");
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
      >
        <Share2 className="h-3.5 w-3.5" />
        Share
      </button>
    </>
  );
}
