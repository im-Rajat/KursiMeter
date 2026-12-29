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
      : "—";
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/profile/${profile.slug}`
      : `https://kursimeter.vercel.app/profile/${profile.slug}`;
  const shareMsg = `${profile.title} — ${scoreText} / 5.0 (${profile.stats.ratingCount} citizen ratings) on KursiMeter. Rate your local chair: ${shareUrl}`;

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 1080;
    const h = 600;
    canvas.width = w;
    canvas.height = h;

    // Background
    ctx.fillStyle = "#0b1a2e";
    ctx.fillRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Top accent bar
    const roleAccent = ROLE_META[profile.roleCategory].accentHex;
    ctx.fillStyle = roleAccent;
    ctx.fillRect(0, 0, w, 12);

    // Brand label
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 26px Segoe UI, sans-serif";
    ctx.fillText("KURSIMETER · PUBLIC REPORT CARD", 64, 78);

    // Demo pill
    ctx.fillStyle = "rgba(251,191,36,0.16)";
    ctx.fillRect(w - 250, 48, 186, 40);
    ctx.fillStyle = "#fcd34d";
    ctx.font = "bold 18px Segoe UI, sans-serif";
    ctx.fillText("PHASE 1 DEMO", w - 226, 75);

    // Role badge text
    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 22px Segoe UI, sans-serif";
    ctx.fillText(ROLE_META[profile.roleCategory].label.toUpperCase(), 64, 150);

    // Title (wrap cleanly)
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px Segoe UI, sans-serif";
    const words = profile.title.split(" ");
    let line = "";
    let ly = 212;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > 640) {
        ctx.fillText(line, 64, ly);
        line = word;
        ly += 54;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 64, ly);

    // Subtitle
    ctx.fillStyle = "#cbd5e1";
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
      ctx.fillStyle =
        t.sentiment === "positive"
          ? "rgba(16,185,129,0.2)"
          : "rgba(244,63,94,0.2)";
      ctx.fillRect(tx, ty, tw, 44);
      ctx.fillStyle = t.sentiment === "positive" ? "#6ee7b7" : "#fda4af";
      ctx.fillText(text, tx + 18, ty + 29);
      tx += tw + 14;
    }

    // Score card on right
    const score = profile.stats.bayesianScore;
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(760, 150, 256, 250);
    ctx.strokeStyle =
      score === null
        ? "#64748b"
        : score >= 3.5
          ? "#10b981"
          : score >= 2.0
            ? "#f59e0b"
            : "#f43f5e";
    ctx.lineWidth = 5;
    ctx.strokeRect(760, 150, 256, 250);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 18px Segoe UI, sans-serif";
    ctx.fillText("CITIZEN SCORE", 815, 200);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 88px Segoe UI, sans-serif";
    ctx.fillText(scoreText, 818, 298);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 22px Segoe UI, sans-serif";
    ctx.fillText("out of 5.0", 832, 336);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "20px Segoe UI, sans-serif";
    ctx.fillText(`${profile.stats.ratingCount} ratings`, 838, 374);

    // Footer bar
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(0, 520, w, 80);
    ctx.fillStyle = "#94a3b8";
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
      showToast("Could not copy — please copy manually.");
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
          People don&apos;t share raw links — download this crisp card for WhatsApp or X.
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
