"use client";

import React, { useEffect, useRef } from "react";
import { Copy, Download, Share2, X } from "lucide-react";
import type { ProfileSummary } from "@/lib/types";
import { ROLE_META } from "@/lib/constants";
import { useApp } from "./AppProvider";

interface ShareCardModalProps {
  profile: ProfileSummary;
  open: boolean;
  onClose: () => void;
}

export function ShareCardModal({ profile, open, onClose }: ShareCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { showToast } = useApp();

  const scoreText =
    profile.stats.bayesianScore !== null
      ? profile.stats.bayesianScore.toFixed(1)
      : "--";
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/profile/${profile.slug}`
      : `https://kursimeter.vercel.app/profile/${profile.slug}`;
  const shareMsg = `${profile.title} - ${scoreText} / 5.0 (${profile.stats.ratingCount} citizen ratings) on KursiMeter. Rate your local chair: ${shareUrl}`;

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 1080;
    const h = 600;
    canvas.width = w;
    canvas.height = h;

    // Warm editorial paper background
    ctx.fillStyle = "#f6f2ea";
    ctx.fillRect(0, 0, w, h);

    // Top vermilion editorial bar
    ctx.fillStyle = "#d9480f";
    ctx.fillRect(0, 0, w, 16);

    // Brand label
    ctx.fillStyle = "#171614";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText("KursiMeter · Public Report Card", 64, 78);

    // Role pill
    ctx.fillStyle = "#ffedd5";
    ctx.fillRect(w - 300, 46, 236, 42);
    ctx.fillStyle = "#c2410c";
    ctx.font = "bold 18px Segoe UI, sans-serif";
    ctx.fillText(ROLE_META[profile.roleCategory].label.toUpperCase().slice(0, 22), w - 280, 74);

    // Title (wrap cleanly)
    ctx.fillStyle = "#171614";
    ctx.font = "bold 46px Georgia, serif";
    const words = profile.title.split(" ");
    let line = "";
    let ly = 195;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 640) {
        ctx.fillText(line, 64, ly);
        line = word;
        ly += 56;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 64, ly);

    // Subtitle
    ctx.fillStyle = "#57534e";
    ctx.font = "24px Segoe UI, sans-serif";
    ctx.fillText(profile.subtitle, 64, ly + 48);

    // Top tags
    const tags = profile.stats.topTags.slice(0, 2);
    let tx = 64;
    const ty = 430;
    ctx.font = "bold 20px Segoe UI, sans-serif";
    for (const t of tags) {
      const text = `${t.label} (${t.count})`;
      const tw = ctx.measureText(text).width + 36;
      ctx.fillStyle = t.sentiment === "positive" ? "#dcfce7" : "#ffe4e6";
      ctx.fillRect(tx, ty, tw, 44);
      ctx.fillStyle = t.sentiment === "positive" ? "#166534" : "#9f1239";
      ctx.fillText(text, tx + 18, ty + 29);
      tx += tw + 14;
    }

    // Hard-shadow Score Card on right
    const score = profile.stats.bayesianScore;
    ctx.fillStyle = "#171614";
    ctx.fillRect(772, 162, 256, 260);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(760, 150, 256, 260);
    ctx.strokeStyle = "#171614";
    ctx.lineWidth = 4;
    ctx.strokeRect(760, 150, 256, 260);

    const scoreColor =
      score === null
        ? "#78716c"
        : score >= 4.0
          ? "#15803d"
          : score >= 3.0
            ? "#0f766e"
            : score >= 2.0
              ? "#d9480f"
              : "#dc2626";

    ctx.fillStyle = "#78716c";
    ctx.font = "bold 17px Segoe UI, sans-serif";
    ctx.fillText("METER SCORE", 826, 200);

    ctx.fillStyle = scoreColor;
    ctx.font = "bold 90px Segoe UI, sans-serif";
    ctx.fillText(scoreText, 816, 300);

    ctx.fillStyle = "#57534e";
    ctx.font = "bold 22px Segoe UI, sans-serif";
    ctx.fillText("out of 5.0", 832, 340);

    ctx.fillStyle = "#d9480f";
    ctx.font = "bold 20px Segoe UI, sans-serif";
    ctx.fillText(`${profile.stats.ratingCount} citizen votes`, 808, 378);

    // Footer bar
    ctx.fillStyle = "#ebe4d6";
    ctx.fillRect(0, 520, w, 80);
    ctx.fillStyle = "#57534e";
    ctx.font = "20px Segoe UI, sans-serif";
    ctx.fillText("kursimeter.vercel.app  ·  Opinion ≠ Official Record", 64, 568);
  }, [open, profile, scoreText]);

  if (!open) return null;

  function downloadPng() {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = `kursimeter-${profile.slug}.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
    showToast("Report card PNG downloaded!");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareMsg);
      showToast("Share text copied!");
    } catch {
      showToast("Could not copy - please copy manually.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-[#111a2b]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <Share2 className="h-5 w-5 text-amber-500" />
          <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Share Report Card
          </h3>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          People don&apos;t share raw links - download this crisp card for WhatsApp or X.
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 shadow-sm dark:border-slate-700">
          <canvas ref={canvasRef} className="block h-auto w-full" />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadPng}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0b1a2e] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 dark:bg-amber-400 dark:text-slate-950"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG Card
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
          >
            Share on WhatsApp
          </a>
          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMsg)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-4 py-2 text-xs font-bold text-white hover:bg-slate-700"
          >
            Share on X
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Text
          </button>
        </div>
      </div>
    </div>
  );
}
